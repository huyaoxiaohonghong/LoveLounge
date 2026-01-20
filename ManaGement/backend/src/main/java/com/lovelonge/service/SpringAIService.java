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
 * Spring AI 服务
 * 使用 AIConfigService 的动态配置调用 OpenAI 兼容 API
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SpringAIService {

    private final CocktailBaseMapper baseMapper;
    private final CocktailIngredientMapper ingredientMapper;
    private final AIConfigService aiConfigService;
    private final RestTemplate restTemplate; // 使用注入的 RestTemplate

    private String lastPrompt = "";

    /**
     * 生成鸡尾酒图片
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
            // 步骤1: 构建鸡尾酒描述
            log.info("📝 步骤1: 构建鸡尾酒描述...");
            String cocktailDescription = buildCocktailDescription(creation);
            generationLog.setInputDescription(cocktailDescription);

            // 步骤2: 使用 Chat API 生成图片描述
            log.info("🤖 步骤2: 调用 Chat API 生成图片描述...");
            String imagePrompt = generateImagePrompt(cocktailDescription);
            this.lastPrompt = imagePrompt;
            generationLog.setGeneratedPrompt(imagePrompt);

            // 步骤3: 使用 Image API 生成图片
            log.info("🖼️ 步骤3: 调用 Image API 生成图片...");
            String imageUrl = generateImage(imagePrompt);
            log.info("✅ 图片生成完成");

            // 保存生成记录
            generationLog.setImageUrl(imageUrl);
            generationLog.setStatus(1);
            generationLog.setGenerationTimeMs((int) (System.currentTimeMillis() - startTime));
            aiConfigService.saveGenerationLog(generationLog);

            return imageUrl;
        } catch (Exception e) {
            log.error("❌ 生成鸡尾酒图片失败", e);

            generationLog.setStatus(0);
            generationLog.setErrorMessage(truncate(e.getMessage(), 500));
            generationLog.setGenerationTimeMs((int) (System.currentTimeMillis() - startTime));
            try {
                aiConfigService.saveGenerationLog(generationLog);
            } catch (Exception ex) {
                log.error("保存生成记录失败", ex);
            }

            return getDefaultImage(creation.getName());
        }
    }

    /**
     * 使用动态配置的 Chat API 生成图片 Prompt
     */
    public String generateImagePrompt(String cocktailDescription) {
        String baseUrl = aiConfigService.getTextBaseUrl();
        String apiKey = aiConfigService.getTextApiKey();
        String model = aiConfigService.getTextModel();

        if (baseUrl == null || baseUrl.isEmpty()) {
            log.warn("文本 API 未配置，使用默认 prompt");
            return getDefaultPrompt();
        }

        try {
            String systemPrompt = """
                    You are a professional cocktail photographer. Based on the following cocktail description,
                    generate a detailed image prompt for creating a stunning, professional cocktail photograph.
                    Focus on: glass type, liquid colors and layers, garnishes, lighting, background atmosphere.
                    Output only the prompt in English, be specific about visual details.
                    """;

            String url = normalizeUrl(baseUrl) + "/chat/completions";

            Map<String, Object> request = new HashMap<>();
            request.put("model", model != null ? model : "gpt-4o-mini");
            request.put("messages", List.of(
                    Map.of("role", "system", "content", systemPrompt),
                    Map.of("role", "user", "content", "Cocktail Description:\n" + cocktailDescription)));
            request.put("temperature", 0.7);

            HttpHeaders headers = createHeaders(apiKey);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

            log.info("📡 Chat API 请求: model={}", model);
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);

            if (response.getBody() != null) {
                List<Map> choices = (List<Map>) response.getBody().get("choices");
                if (choices != null && !choices.isEmpty()) {
                    Map message = (Map) choices.get(0).get("message");
                    if (message != null) {
                        String content = (String) message.get("content");
                        log.info("✅ Chat API 响应: {} 字符", content != null ? content.length() : 0);
                        return content != null ? content : getDefaultPrompt();
                    }
                }
            }
        } catch (Exception e) {
            log.error("Chat API 调用失败: {}", e.getMessage());
        }

        return getDefaultPrompt();
    }

    /**
     * 使用动态配置的 Image API 生成图片
     */
    public String generateImage(String prompt) {
        String baseUrl = aiConfigService.getImageBaseUrl();
        String apiKey = aiConfigService.getImageApiKey();
        String model = aiConfigService.getImageModel();

        if (baseUrl == null || baseUrl.isEmpty()) {
            log.warn("图片 API 未配置，返回占位图");
            return getDefaultImage("AI");
        }

        try {
            String url = normalizeUrl(baseUrl) + "/images/generations";

            Map<String, Object> request = new HashMap<>();
            request.put("model", model != null ? model : "dall-e-3");
            request.put("prompt", prompt);
            request.put("n", 1);
            request.put("size", "1024x1024");

            HttpHeaders headers = createHeaders(apiKey);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

            log.info("📡 Image API 请求: model={}", model);
            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);

            if (response.getBody() != null) {
                List<Map> data = (List<Map>) response.getBody().get("data");
                if (data != null && !data.isEmpty()) {
                    String imageUrl = (String) data.get(0).get("url");
                    if (imageUrl != null && !imageUrl.isEmpty()) {
                        log.info("✅ Image API 生成成功");
                        return imageUrl;
                    }
                    // 尝试获取 Base64
                    String b64Json = (String) data.get(0).get("b64_json");
                    if (b64Json != null && !b64Json.isEmpty()) {
                        log.info("✅ Image API 返回 Base64 图片");
                        return "data:image/png;base64," + b64Json;
                    }
                }
            }
        } catch (Exception e) {
            log.error("Image API 调用失败: {}", e.getMessage());
        }

        return getDefaultImage("AI");
    }

    /**
     * 通用对话
     */
    public String chat(String userMessage) {
        return chat(null, userMessage);
    }

    /**
     * 带系统提示的对话
     */
    public String chat(String systemPrompt, String userMessage) {
        String baseUrl = aiConfigService.getTextBaseUrl();
        String apiKey = aiConfigService.getTextApiKey();
        String model = aiConfigService.getTextModel();

        String url = normalizeUrl(baseUrl) + "/chat/completions";

        List<Map<String, String>> messages = new java.util.ArrayList<>();
        if (systemPrompt != null && !systemPrompt.isEmpty()) {
            messages.add(Map.of("role", "system", "content", systemPrompt));
        }
        messages.add(Map.of("role", "user", "content", userMessage));

        Map<String, Object> request = new HashMap<>();
        request.put("model", model != null ? model : "gpt-4o-mini");
        request.put("messages", messages);
        request.put("temperature", 0.7);

        HttpHeaders headers = createHeaders(apiKey);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

        ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);

        if (response.getBody() != null) {
            List<Map> choices = (List<Map>) response.getBody().get("choices");
            if (choices != null && !choices.isEmpty()) {
                Map message = (Map) choices.get(0).get("message");
                if (message != null) {
                    return (String) message.get("content");
                }
            }
        }

        throw new RuntimeException("AI 对话失败");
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

        if (creation.getBaseId() != null) {
            CocktailBase base = baseMapper.selectById(creation.getBaseId());
            if (base != null) {
                desc.append("基酒: ").append(base.getName())
                        .append(" (").append(base.getNameEn()).append(")")
                        .append(", 颜色: ").append(base.getColor()).append("\n");
            }
        }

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

    private HttpHeaders createHeaders(String apiKey) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (apiKey != null && !apiKey.isEmpty()) {
            headers.setBearerAuth(apiKey);
        }
        return headers;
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

    private String truncate(String str, int maxLen) {
        if (str == null)
            return null;
        return str.length() > maxLen ? str.substring(0, maxLen) : str;
    }

    private String getDefaultPrompt() {
        return "A beautiful professional cocktail photograph, elegant glass, ambient lighting, bar setting";
    }

    private String getDefaultImage(String name) {
        return "https://placehold.co/512x512/1a0a2e/ff6b9d?text=" +
                java.net.URLEncoder.encode(name, java.nio.charset.StandardCharsets.UTF_8);
    }

    public String getLastPrompt() {
        return lastPrompt;
    }
}
