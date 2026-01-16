package com.lovelonge.service;

import com.lovelonge.entity.AIGenerationLog;
import com.lovelonge.entity.CocktailBase;
import com.lovelonge.entity.CocktailCreation;
import com.lovelonge.entity.CocktailIngredient;
import com.lovelonge.mapper.CocktailBaseMapper;
import com.lovelonge.mapper.CocktailIngredientMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * AI 图片生成服务
 * 支持 CLIProxyAPI、原生 Gemini API、OpenAI API
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GeminiImageService {

    private final CocktailBaseMapper baseMapper;
    private final CocktailIngredientMapper ingredientMapper;
    private final AIConfigService aiConfigService;
    private final RestTemplate restTemplate = new RestTemplate();

    private String lastPrompt = "";

    /**
     * 生成鸡尾酒图片
     * 1. 使用文本 API 生成详细的图片描述
     * 2. 使用图片 API 生成图片
     * 3. 保存生成记录
     */
    public String generateCocktailImage(CocktailCreation creation) {
        log.info("🍸 开始生成鸡尾酒图片: {}", creation.getName());
        long startTime = System.currentTimeMillis();

        AIGenerationLog generationLog = new AIGenerationLog();
        generationLog.setCocktailId(creation.getId());
        generationLog.setCocktailName(creation.getName());
        generationLog.setTextModel(aiConfigService.getTextModel());
        generationLog.setImageModel(aiConfigService.getImageModel());
        generationLog.setUserId(creation.getUserId());

        try {
            // 构建详细的鸡尾酒描述
            log.info("📝 步骤1: 构建鸡尾酒描述...");
            String cocktailDescription = buildCocktailDescription(creation);
            log.info("📝 鸡尾酒描述:\n{}", cocktailDescription);
            generationLog.setInputDescription(cocktailDescription);

            // 使用文本 API 生成更详细的视觉描述
            log.info("🤖 步骤2: 调用文本 API 生成图片描述...");
            String imagePrompt = generateImagePrompt(cocktailDescription);
            this.lastPrompt = imagePrompt;
            log.info("🎨 生成的图片描述: {}",
                    imagePrompt.length() > 200 ? imagePrompt.substring(0, 200) + "..." : imagePrompt);
            generationLog.setGeneratedPrompt(imagePrompt);

            // 调用图片 API 生成图片
            log.info("🖼️ 步骤3: 调用图片 API 生成图片...");
            String imageUrl = callImageApi(imagePrompt);
            log.info("✅ 图片生成完成: {}", imageUrl.length() > 100 ? imageUrl.substring(0, 100) + "..." : imageUrl);

            // 保存生成记录
            generationLog.setImageUrl(imageUrl);
            generationLog.setStatus(1);
            generationLog.setGenerationTimeMs((int) (System.currentTimeMillis() - startTime));
            aiConfigService.saveGenerationLog(generationLog);
            log.info("📊 生成记录已保存，耗时 {} ms", generationLog.getGenerationTimeMs());

            return imageUrl;
        } catch (Exception e) {
            log.error("❌ 生成鸡尾酒图片失败", e);

            // 保存失败记录
            generationLog.setStatus(0);
            generationLog.setErrorMessage(e.getMessage() != null && e.getMessage().length() > 500
                    ? e.getMessage().substring(0, 500)
                    : e.getMessage());
            generationLog.setGenerationTimeMs((int) (System.currentTimeMillis() - startTime));
            try {
                aiConfigService.saveGenerationLog(generationLog);
            } catch (Exception ex) {
                log.error("保存生成记录失败", ex);
            }

            // 返回默认图片
            return "https://placehold.co/512x512/1a0a2e/ff6b9d?text=" +
                    java.net.URLEncoder.encode(creation.getName(), java.nio.charset.StandardCharsets.UTF_8);
        }
    }

    /**
     * 构建鸡尾酒描述
     */
    private String buildCocktailDescription(CocktailCreation creation) {
        StringBuilder desc = new StringBuilder();
        desc.append("鸡尾酒名称: ").append(creation.getName()).append("\n");

        if (creation.getDescription() != null) {
            desc.append("故事: ").append(creation.getDescription()).append("\n");
        }

        // 获取基酒信息
        if (creation.getBaseId() != null) {
            CocktailBase base = baseMapper.selectById(creation.getBaseId());
            if (base != null) {
                desc.append("基酒: ").append(base.getName())
                        .append(" (").append(base.getNameEn()).append(")")
                        .append(", 颜色: ").append(base.getColor()).append("\n");
            }
        }

        // 获取配料信息
        if (creation.getIngredients() != null && !creation.getIngredients().isEmpty()) {
            List<Long> ingredientIds = creation.getIngredients().stream()
                    .map(CocktailCreation.IngredientItem::getId)
                    .collect(Collectors.toList());

            List<CocktailIngredient> ingredients = ingredientMapper.selectBatchIds(ingredientIds);
            Map<Long, CocktailIngredient> ingredientMap = ingredients.stream()
                    .collect(Collectors.toMap(CocktailIngredient::getId, i -> i));

            desc.append("配料: ");
            for (CocktailCreation.IngredientItem item : creation.getIngredients()) {
                CocktailIngredient ingredient = ingredientMap.get(item.getId());
                if (ingredient != null) {
                    desc.append(ingredient.getName())
                            .append("(").append(item.getAmount()).append(item.getUnit()).append("), ");
                }
            }
            desc.append("\n");
        }

        return desc.toString();
    }

    /**
     * 使用文本 API 生成图片 Prompt
     * 支持 CLIProxyAPI (OpenAI 格式) 和原生 Gemini API
     */
    private String generateImagePrompt(String cocktailDescription) {
        String baseUrl = aiConfigService.getTextBaseUrl();
        String apiKey = aiConfigService.getTextApiKey();
        String model = aiConfigService.getTextModel();

        // 如果没有配置模型，使用默认模型
        if (model == null || model.isEmpty()) {
            model = "gemini-1.5-flash";
        }

        if (baseUrl.isEmpty()) {
            // 如果没有配置 URL，返回基础 prompt
            log.warn("文本 API 未配置，使用默认 prompt");
            return "A beautiful professional cocktail photograph, elegant glass, ambient lighting, bar setting, " +
                    cocktailDescription.replace("\n", ", ");
        }

        try {
            String systemPrompt = "You are a professional cocktail photographer. Based on the following cocktail description, "
                    +
                    "generate a detailed image prompt for creating a stunning, professional cocktail photograph. " +
                    "Focus on: glass type, liquid colors and layers, garnishes, lighting, background atmosphere. " +
                    "Output only the prompt in English, be specific about visual details.";

            String userPrompt = "Cocktail Description:\n" + cocktailDescription;

            // 判断 API 类型并调用
            if (baseUrl.contains("googleapis.com")) {
                // 原生 Gemini API
                return callGeminiNativeApi(baseUrl, apiKey, model, systemPrompt + "\n\n" + userPrompt);
            } else {
                // CLIProxyAPI 或 OpenAI 兼容 API
                return callOpenAICompatibleApi(baseUrl, apiKey, model, systemPrompt, userPrompt);
            }
        } catch (Exception e) {
            log.error("文本 API 调用失败: {}", e.getMessage());
        }

        return "A beautiful professional cocktail photograph, elegant glass, ambient lighting, bar setting";
    }

    /**
     * 调用 OpenAI 兼容 API (CLIProxyAPI)
     */
    private String callOpenAICompatibleApi(String baseUrl, String apiKey, String model,
            String systemPrompt, String userPrompt) {
        String url = normalizeUrl(baseUrl) + "/chat/completions";

        Map<String, Object> request = new HashMap<>();
        request.put("model", model);
        request.put("messages", List.of(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", userPrompt)));
        request.put("temperature", 0.7);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        // CLIProxyAPI 可能不需要 API Key（服务端已配置 OAuth）
        if (apiKey != null && !apiKey.isEmpty()) {
            headers.setBearerAuth(apiKey);
        }
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

        log.info("📡 OpenAI 兼容 API 请求: URL={}, Model={}", url, model);
        ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);
        log.info("📡 API 响应状态: {}", response.getStatusCode());

        if (response.getBody() != null) {
            Map body = response.getBody();
            List<Map> choices = (List<Map>) body.get("choices");
            if (choices != null && !choices.isEmpty()) {
                Map message = (Map) choices.get(0).get("message");
                if (message != null) {
                    String content = (String) message.get("content");
                    log.info("✅ 成功获取响应: {} 字符", content != null ? content.length() : 0);
                    return content;
                }
            }
        }

        throw new RuntimeException("未能从 API 获取响应");
    }

    /**
     * 调用原生 Gemini API
     */
    private String callGeminiNativeApi(String baseUrl, String apiKey, String model, String prompt) {
        String url = normalizeUrl(baseUrl) + "/models/" + model + ":generateContent?key=" + apiKey.substring(0, 10)
                + "...";
        String fullUrl = normalizeUrl(baseUrl) + "/models/" + model + ":generateContent?key=" + apiKey;

        Map<String, Object> request = new HashMap<>();
        request.put("contents", List.of(Map.of(
                "parts", List.of(Map.of("text", prompt)))));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

        log.info("📡 Gemini API 请求: URL={}, Model={}", url, model);
        log.info("📡 Prompt 长度: {} 字符", prompt.length());

        ResponseEntity<Map> response = restTemplate.exchange(fullUrl, HttpMethod.POST, entity, Map.class);
        log.info("📡 API 响应状态: {}", response.getStatusCode());

        if (response.getBody() != null) {
            Map body = response.getBody();
            List<Map> candidates = (List<Map>) body.get("candidates");
            if (candidates != null && !candidates.isEmpty()) {
                Map content = (Map) candidates.get(0).get("content");
                List<Map> parts = (List<Map>) content.get("parts");
                if (parts != null && !parts.isEmpty()) {
                    String text = (String) parts.get(0).get("text");
                    log.info("✅ 成功获取 Gemini 响应: {} 字符", text != null ? text.length() : 0);
                    return text;
                }
            }
        }

        throw new RuntimeException("未能从 Gemini API 获取响应");
    }

    /**
     * 调用图片 API 生成图片
     * TODO: 目前 CLIProxyAPI 主要支持文本生成，图片生成需要根据实际情况调整
     */
    private String callImageApi(String prompt) {
        String baseUrl = aiConfigService.getImageBaseUrl();
        String apiKey = aiConfigService.getImageApiKey();
        String model = aiConfigService.getImageModel();

        if (baseUrl.isEmpty() || apiKey.isEmpty()) {
            log.warn("图片 API 未配置，返回占位图");
            return "https://placehold.co/512x512/1a0a2e/ff6b9d?text=Cocktail";
        }

        try {
            // 尝试 OpenAI 的 DALL-E 格式
            if (baseUrl.contains("openai.com") || model.contains("dall-e")) {
                return callDallEApi(baseUrl, apiKey, model, prompt);
            }

            // 尝试原生 Imagen API（需要 Imagen 模型，如 imagen-3.0-generate-001）
            if (baseUrl.contains("googleapis.com") && model.contains("imagen")) {
                return callImagenNativeApi(baseUrl, apiKey, model, prompt);
            }

            // Gemini 免费版不支持图片生成，返回占位图
            log.info("当前配置不支持图片生成（Gemini 免费版无 Imagen），返回占位图");
            return "https://placehold.co/512x512/1a0a2e/ff6b9d?text=Cocktail";

        } catch (Exception e) {
            log.error("图片 API 调用失败: {}", e.getMessage());
        }

        return "https://placehold.co/512x512/1a0a2e/ff6b9d?text=Cocktail";
    }

    /**
     * 调用 DALL-E API
     */
    private String callDallEApi(String baseUrl, String apiKey, String model, String prompt) {
        String url = normalizeUrl(baseUrl) + "/images/generations";

        Map<String, Object> request = new HashMap<>();
        request.put("model", model);
        request.put("prompt", prompt);
        request.put("n", 1);
        request.put("size", "1024x1024");

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

        ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);

        if (response.getBody() != null) {
            Map body = response.getBody();
            List<Map> data = (List<Map>) body.get("data");
            if (data != null && !data.isEmpty()) {
                return (String) data.get(0).get("url");
            }
        }

        throw new RuntimeException("未能从 DALL-E API 获取图片");
    }

    /**
     * 调用原生 Imagen API
     */
    private String callImagenNativeApi(String baseUrl, String apiKey, String model, String prompt) {
        String url = normalizeUrl(baseUrl) + "/models/" + model + ":predict?key=" + apiKey;

        Map<String, Object> request = new HashMap<>();
        request.put("instances", List.of(Map.of("prompt", prompt)));
        request.put("parameters", Map.of(
                "sampleCount", 1,
                "aspectRatio", "1:1",
                "safetyFilterLevel", "block_few"));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

        ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);

        if (response.getBody() != null) {
            Map body = response.getBody();
            List<Map> predictions = (List<Map>) body.get("predictions");
            if (predictions != null && !predictions.isEmpty()) {
                String base64Image = (String) predictions.get(0).get("bytesBase64Encoded");
                return "data:image/png;base64," + base64Image;
            }
        }

        throw new RuntimeException("未能从 Imagen API 获取图片");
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

    public String getLastPrompt() {
        return lastPrompt;
    }
}
