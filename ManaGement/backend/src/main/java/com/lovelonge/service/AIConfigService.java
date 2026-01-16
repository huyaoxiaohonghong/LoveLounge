package com.lovelonge.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.lovelonge.entity.AIConfig;
import com.lovelonge.entity.AIGenerationLog;
import com.lovelonge.mapper.AIConfigMapper;
import com.lovelonge.mapper.AIGenerationLogMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

/**
 * AI API 配置服务
 * 支持自定义 URL 和 Key，动态获取模型列表
 * 使用数据库持久化存储配置
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AIConfigService {

    private final AIConfigMapper aiConfigMapper;
    private final AIGenerationLogMapper generationLogMapper;
    private final RestTemplate restTemplate = new RestTemplate();

    // 模型缓存（避免频繁查询）
    private static final Map<String, List<Map<String, String>>> modelsCache = new HashMap<>();

    /**
     * 获取配置
     */
    public Map<String, Object> getConfig() {
        Map<String, Object> result = new HashMap<>();

        // 文本生成 API 配置
        AIConfig textConfig = aiConfigMapper.selectByConfigType("text");
        Map<String, Object> text = new HashMap<>();
        if (textConfig != null) {
            text.put("baseUrl", textConfig.getBaseUrl() != null ? textConfig.getBaseUrl() : "");
            text.put("apiKey", maskApiKey(textConfig.getApiKey()));
            text.put("model", textConfig.getModel() != null ? textConfig.getModel() : "");
            text.put("models", modelsCache.getOrDefault("text", new ArrayList<>()));
        } else {
            text.put("baseUrl", "");
            text.put("apiKey", "");
            text.put("model", "");
            text.put("models", new ArrayList<>());
        }
        result.put("text", text);

        // 图片生成 API 配置
        AIConfig imageConfig = aiConfigMapper.selectByConfigType("image");
        Map<String, Object> image = new HashMap<>();
        if (imageConfig != null) {
            image.put("baseUrl", imageConfig.getBaseUrl() != null ? imageConfig.getBaseUrl() : "");
            image.put("apiKey", maskApiKey(imageConfig.getApiKey()));
            image.put("model", imageConfig.getModel() != null ? imageConfig.getModel() : "");
            image.put("models", modelsCache.getOrDefault("image", new ArrayList<>()));
        } else {
            image.put("baseUrl", "");
            image.put("apiKey", "");
            image.put("model", "");
            image.put("models", new ArrayList<>());
        }
        result.put("image", image);

        return result;
    }

    /**
     * 测试连接并获取模型列表
     */
    public Map<String, Object> testConnection(String type, String baseUrl, String apiKey) {
        Map<String, Object> result = new HashMap<>();

        if (baseUrl == null || baseUrl.isEmpty()) {
            result.put("success", false);
            result.put("message", "URL 不能为空");
            return result;
        }

        try {
            // 获取当前配置
            AIConfig config = aiConfigMapper.selectByConfigType(type);
            String effectiveApiKey = apiKey;

            // 如果传入的是掩码，使用数据库中的 key
            if (apiKey != null && apiKey.startsWith("***") && config != null) {
                effectiveApiKey = config.getApiKey();
            }

            List<Map<String, String>> models = fetchModels(baseUrl, effectiveApiKey);
            modelsCache.put(type, models);

            result.put("success", true);
            result.put("models", models);
            result.put("message", "连接成功，获取到 " + models.size() + " 个模型");
        } catch (Exception e) {
            log.error("API 连接测试失败: {}", e.getMessage());
            result.put("success", false);
            result.put("message", e.getMessage());
            result.put("models", new ArrayList<>());
        }

        return result;
    }

    /**
     * 保存配置到数据库
     */
    public void saveConfig(String type, String baseUrl, String apiKey, String model) {
        AIConfig config = aiConfigMapper.selectByConfigType(type);

        if (config == null) {
            // 创建新配置
            config = new AIConfig();
            config.setConfigType(type);
            config.setEnabled(true);
        }

        if (baseUrl != null && !baseUrl.isEmpty()) {
            config.setBaseUrl(baseUrl);
        }
        if (apiKey != null && !apiKey.isEmpty() && !apiKey.startsWith("***")) {
            config.setApiKey(apiKey);
        }
        if (model != null && !model.isEmpty()) {
            config.setModel(model);
        }

        if (config.getId() == null) {
            aiConfigMapper.insert(config);
            log.info("创建新的 AI 配置: type={}, model={}", type, model);
        } else {
            aiConfigMapper.updateById(config);
            log.info("更新 AI 配置: type={}, model={}", type, model);
        }
    }

    /**
     * 保存生成记录
     */
    public void saveGenerationLog(AIGenerationLog generationLog) {
        generationLogMapper.insert(generationLog);
    }

    /**
     * 获取生成记录列表
     */
    public List<AIGenerationLog> getGenerationLogs(Long userId, int limit) {
        LambdaQueryWrapper<AIGenerationLog> wrapper = new LambdaQueryWrapper<>();
        if (userId != null) {
            wrapper.eq(AIGenerationLog::getUserId, userId);
        }
        wrapper.orderByDesc(AIGenerationLog::getCreateTime);
        wrapper.last("LIMIT " + limit);
        return generationLogMapper.selectList(wrapper);
    }

    /**
     * 获取模型列表
     */
    private List<Map<String, String>> fetchModels(String baseUrl, String apiKey) {
        List<Map<String, String>> models = new ArrayList<>();

        // 标准化 URL
        String url = normalizeUrl(baseUrl) + "/models";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        // 判断认证方式
        if (baseUrl.contains("googleapis.com") && !baseUrl.contains("v1/")) {
            if (apiKey != null && !apiKey.isEmpty()) {
                url += "?key=" + apiKey;
            }
        } else {
            if (apiKey != null && !apiKey.isEmpty()) {
                headers.setBearerAuth(apiKey);
            }
        }

        try {
            HttpEntity<Void> entity = new HttpEntity<>(headers);
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Map<String, Object> body = response.getBody();

                Object modelsData = body.get("models");
                if (modelsData == null) {
                    modelsData = body.get("data");
                }

                if (modelsData instanceof List) {
                    for (Object item : (List<?>) modelsData) {
                        if (item instanceof Map) {
                            Map<?, ?> modelInfo = (Map<?, ?>) item;
                            Map<String, String> model = new HashMap<>();

                            String id = getString(modelInfo, "name");
                            if (id == null || id.isEmpty()) {
                                id = getString(modelInfo, "id");
                            }
                            if (id != null && id.startsWith("models/")) {
                                id = id.substring(7);
                            }

                            model.put("id", id);
                            model.put("name", getString(modelInfo, "displayName"));
                            if (model.get("name") == null) {
                                model.put("name", id);
                            }
                            model.put("description", getString(modelInfo, "description"));

                            if (id != null && !id.isEmpty()) {
                                models.add(model);
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.error("获取模型列表失败: {}", e.getMessage());
            throw new RuntimeException("获取模型列表失败: " + e.getMessage());
        }

        // 如果没有获取到模型，添加默认选项
        if (models.isEmpty()) {
            if (baseUrl.contains("45.114.126.30:8317") || baseUrl.contains("cliproxy")) {
                models.add(createModel("gemini-3-flash-preview", "Gemini 3 Flash Preview"));
                models.add(createModel("gemini-2.5-pro", "Gemini 2.5 Pro"));
                models.add(createModel("gemini-2.5-flash", "Gemini 2.5 Flash"));
            } else if (baseUrl.contains("googleapis.com")) {
                models.add(createModel("gemini-2.0-flash", "Gemini 2.0 Flash"));
                models.add(createModel("gemini-1.5-pro", "Gemini 1.5 Pro"));
                models.add(createModel("gemini-1.5-flash", "Gemini 1.5 Flash"));
            } else if (baseUrl.contains("openai.com")) {
                models.add(createModel("gpt-4o", "GPT-4o"));
                models.add(createModel("gpt-4o-mini", "GPT-4o Mini"));
                models.add(createModel("dall-e-3", "DALL-E 3"));
            }
        }

        return models;
    }

    private Map<String, String> createModel(String id, String name) {
        Map<String, String> model = new HashMap<>();
        model.put("id", id);
        model.put("name", name);
        return model;
    }

    private String getString(Map<?, ?> map, String key) {
        Object value = map.get(key);
        return value != null ? value.toString() : null;
    }

    private String normalizeUrl(String url) {
        if (url == null)
            return "";
        url = url.trim();
        if (url.endsWith("/")) {
            url = url.substring(0, url.length() - 1);
        }
        return url;
    }

    /**
     * 获取配置的文本 API URL（从数据库）
     */
    public String getTextBaseUrl() {
        AIConfig config = aiConfigMapper.selectByConfigType("text");
        return config != null && config.getBaseUrl() != null ? config.getBaseUrl() : "";
    }

    /**
     * 获取配置的文本 API Key（从数据库）
     */
    public String getTextApiKey() {
        AIConfig config = aiConfigMapper.selectByConfigType("text");
        return config != null && config.getApiKey() != null ? config.getApiKey() : "";
    }

    /**
     * 获取配置的文本模型（从数据库）
     */
    public String getTextModel() {
        AIConfig config = aiConfigMapper.selectByConfigType("text");
        return config != null && config.getModel() != null ? config.getModel() : "";
    }

    /**
     * 获取配置的图片 API URL（从数据库）
     */
    public String getImageBaseUrl() {
        AIConfig config = aiConfigMapper.selectByConfigType("image");
        return config != null && config.getBaseUrl() != null ? config.getBaseUrl() : "";
    }

    /**
     * 获取配置的图片 API Key（从数据库）
     */
    public String getImageApiKey() {
        AIConfig config = aiConfigMapper.selectByConfigType("image");
        return config != null && config.getApiKey() != null ? config.getApiKey() : "";
    }

    /**
     * 获取配置的图片模型（从数据库）
     */
    public String getImageModel() {
        AIConfig config = aiConfigMapper.selectByConfigType("image");
        return config != null && config.getModel() != null ? config.getModel() : "";
    }

    /**
     * 掩码 API Key
     */
    private String maskApiKey(String apiKey) {
        if (apiKey == null || apiKey.isEmpty()) {
            return "";
        }
        if (apiKey.length() <= 8) {
            return "***";
        }
        return apiKey.substring(0, 4) + "***" + apiKey.substring(apiKey.length() - 4);
    }
}
