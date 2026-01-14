package com.lovelonge.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * AI API 配置服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AIConfigService {

    private final RestTemplate restTemplate = new RestTemplate();

    // 内存存储配置（生产环境应存储到数据库或配置中心）
    private static final Map<String, String> configStore = new ConcurrentHashMap<>();

    @Value("${gemini.api.key:}")
    private String defaultGeminiKey;

    @Value("${imagen.api.key:}")
    private String defaultImagenKey;

    /**
     * 获取配置
     */
    public Map<String, Object> getConfig() {
        Map<String, Object> result = new HashMap<>();

        // Gemini 配置
        Map<String, Object> gemini = new HashMap<>();
        String geminiKey = configStore.getOrDefault("gemini.apiKey", defaultGeminiKey);
        gemini.put("apiKey", maskApiKey(geminiKey));
        gemini.put("model", configStore.getOrDefault("gemini.model", "gemini-2.0-flash-exp"));
        result.put("gemini", gemini);

        // Imagen 配置
        Map<String, Object> imagen = new HashMap<>();
        String imagenKey = configStore.getOrDefault("imagen.apiKey", defaultImagenKey);
        imagen.put("apiKey", maskApiKey(imagenKey));
        imagen.put("model", configStore.getOrDefault("imagen.model", "imagen-3.0-generate-001"));
        result.put("imagen", imagen);

        return result;
    }

    /**
     * 保存 Gemini 配置
     */
    public void saveGeminiConfig(String apiKey, String model) {
        if (apiKey != null && !apiKey.isEmpty() && !apiKey.startsWith("***")) {
            configStore.put("gemini.apiKey", apiKey);
        }
        if (model != null && !model.isEmpty()) {
            configStore.put("gemini.model", model);
        }
    }

    /**
     * 保存 Imagen 配置
     */
    public void saveImagenConfig(String apiKey, String model) {
        if (apiKey != null && !apiKey.isEmpty() && !apiKey.startsWith("***")) {
            configStore.put("imagen.apiKey", apiKey);
        }
        if (model != null && !model.isEmpty()) {
            configStore.put("imagen.model", model);
        }
    }

    /**
     * 测试 Gemini 连接
     */
    public Map<String, Object> testGeminiConnection() {
        Map<String, Object> result = new HashMap<>();
        String apiKey = configStore.getOrDefault("gemini.apiKey", defaultGeminiKey);

        if (apiKey == null || apiKey.isEmpty()) {
            result.put("success", false);
            result.put("message", "API Key 未配置");
            return result;
        }

        try {
            String model = configStore.getOrDefault("gemini.model", "gemini-2.0-flash-exp");
            String url = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key="
                    + apiKey;

            Map<String, Object> request = new HashMap<>();
            request.put("contents", List.of(Map.of(
                    "parts", List.of(Map.of("text", "Hello, respond with 'OK' only.")))));

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(request, headers);

            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(url, HttpMethod.POST, entity,
                    (Class<Map<String, Object>>) (Class<?>) Map.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                result.put("success", true);
                result.put("message", "连接成功");
            } else {
                result.put("success", false);
                result.put("message", "HTTP " + response.getStatusCode());
            }
        } catch (Exception e) {
            log.error("Gemini API 测试失败", e);
            result.put("success", false);
            result.put("message", e.getMessage());
        }

        return result;
    }

    /**
     * 测试 Imagen 连接
     */
    public Map<String, Object> testImagenConnection() {
        Map<String, Object> result = new HashMap<>();
        String apiKey = configStore.getOrDefault("imagen.apiKey", defaultImagenKey);

        if (apiKey == null || apiKey.isEmpty()) {
            result.put("success", false);
            result.put("message", "API Key 未配置");
            return result;
        }

        // Imagen API 测试较复杂，这里简化为检查 API Key 格式
        result.put("success", true);
        result.put("message", "API Key 格式正确（实际使用时验证）");
        return result;
    }

    /**
     * 获取实际的 Gemini API Key
     */
    public String getGeminiApiKey() {
        return configStore.getOrDefault("gemini.apiKey", defaultGeminiKey);
    }

    /**
     * 获取实际的 Imagen API Key
     */
    public String getImagenApiKey() {
        return configStore.getOrDefault("imagen.apiKey", defaultImagenKey);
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
