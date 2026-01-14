package com.lovelonge.service;

import com.lovelonge.entity.CocktailBase;
import com.lovelonge.entity.CocktailCreation;
import com.lovelonge.entity.CocktailIngredient;
import com.lovelonge.mapper.CocktailBaseMapper;
import com.lovelonge.mapper.CocktailIngredientMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Gemini + Imagen 图片生成服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GeminiImageService {

    private final CocktailBaseMapper baseMapper;
    private final CocktailIngredientMapper ingredientMapper;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${gemini.api.key:}")
    private String geminiApiKey;

    @Value("${imagen.api.key:}")
    private String imagenApiKey;

    private String lastPrompt = "";

    /**
     * 生成鸡尾酒图片
     * 1. 使用 Gemini 生成详细的图片描述
     * 2. 使用 Imagen API 生成图片
     */
    public String generateCocktailImage(CocktailCreation creation) {
        try {
            // 构建详细的鸡尾酒描述
            String cocktailDescription = buildCocktailDescription(creation);

            // 使用 Gemini 生成更详细的视觉描述
            String imagePrompt = generateImagePrompt(cocktailDescription);
            this.lastPrompt = imagePrompt;

            // 调用 Imagen API 生成图片
            String imageUrl = callImagenApi(imagePrompt);

            return imageUrl;
        } catch (Exception e) {
            log.error("生成鸡尾酒图片失败", e);
            // 返回默认图片
            return "/images/cocktail-default.png";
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
     * 使用 Gemini 生成图片 Prompt
     */
    private String generateImagePrompt(String cocktailDescription) {
        if (geminiApiKey == null || geminiApiKey.isEmpty()) {
            // 如果没有 API Key，返回基础 prompt
            return "A beautiful professional cocktail photograph, elegant glass, ambient lighting, bar setting, " +
                    cocktailDescription.replace("\n", ", ");
        }

        try {
            String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key="
                    + geminiApiKey;

            Map<String, Object> request = new HashMap<>();
            request.put("contents", List.of(Map.of(
                    "parts", List.of(Map.of(
                            "text",
                            "You are a professional cocktail photographer. Based on the following cocktail description, "
                                    +
                                    "generate a detailed image prompt for creating a stunning, professional cocktail photograph. "
                                    +
                                    "Focus on: glass type, liquid colors and layers, garnishes, lighting, background atmosphere. "
                                    +
                                    "Output only the prompt in English, be specific about visual details.\n\n" +
                                    "Cocktail Description:\n" + cocktailDescription)))));

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.POST, entity, Map.class);

            if (response.getBody() != null) {
                Map body = response.getBody();
                List<Map> candidates = (List<Map>) body.get("candidates");
                if (candidates != null && !candidates.isEmpty()) {
                    Map content = (Map) candidates.get(0).get("content");
                    List<Map> parts = (List<Map>) content.get("parts");
                    if (parts != null && !parts.isEmpty()) {
                        return (String) parts.get(0).get("text");
                    }
                }
            }
        } catch (Exception e) {
            log.error("Gemini API 调用失败", e);
        }

        return "A beautiful professional cocktail photograph, elegant glass, ambient lighting, bar setting";
    }

    /**
     * 调用 Imagen API 生成图片
     */
    private String callImagenApi(String prompt) {
        if (imagenApiKey == null || imagenApiKey.isEmpty()) {
            // 如果没有 Imagen API Key，返回占位图
            log.warn("Imagen API Key 未配置，返回占位图");
            return "https://placehold.co/512x512/1a0a2e/ff6b9d?text=Cocktail";
        }

        try {
            // Imagen 3 API 调用
            String url = "https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-001:predict?key="
                    + imagenApiKey;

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
                    // 这里可以将 base64 保存到文件系统或云存储
                    // 暂时返回 data URL
                    return "data:image/png;base64," + base64Image;
                }
            }
        } catch (Exception e) {
            log.error("Imagen API 调用失败", e);
        }

        return "https://placehold.co/512x512/1a0a2e/ff6b9d?text=Cocktail";
    }

    public String getLastPrompt() {
        return lastPrompt;
    }
}
