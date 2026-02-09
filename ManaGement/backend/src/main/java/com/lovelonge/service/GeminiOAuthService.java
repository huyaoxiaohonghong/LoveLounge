package com.lovelonge.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.lovelonge.entity.GeminiOAuthConfig;
import com.lovelonge.mapper.GeminiOAuthConfigMapper;
import com.lovelonge.util.AESUtil;
import com.lovelonge.util.StateUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Gemini OAuth服务
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GeminiOAuthService {

    @Value("${gemini.service.url:http://localhost:3001}")
    private String geminiServiceUrl;

    private final GeminiOAuthConfigMapper oauthConfigMapper;
    private final RestTemplate restTemplate;

    /**
     * 获取OAuth授权URL（PKCE模式：包含codeVerifier）
     */
    public Map<String, String> getAuthUrl(String state) {
        try {
            String url = geminiServiceUrl + "/api/gemini/auth/url?state=" + state;
            ResponseEntity<Map> response = restTemplate.getForEntity(url, Map.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<String, Object> body = response.getBody();

                // ✅ 返回完整的PKCE数据
                Map<String, String> result = new HashMap<>();
                result.put("authUrl", (String) body.get("authUrl"));
                result.put("codeVerifier", (String) body.get("codeVerifier"));
                result.put("codeChallenge", (String) body.get("codeChallenge"));

                log.info("✅ 生成PKCE授权URL: codeVerifier={}, codeChallenge={}",
                        ((String) body.get("codeVerifier")).substring(0, 20) + "...",
                        ((String) body.get("codeChallenge")).substring(0, 20) + "...");

                return result;
            }

            throw new RuntimeException("获取授权URL失败");
        } catch (Exception e) {
            log.error("获取授权URL失败", e);
            throw new RuntimeException("无法连接到Gemini服务: " + e.getMessage());
        }
    }

    /**
     * 生成state参数（包含userId）
     */
    public String generateState(Long userId) {
        return StateUtil.generateState(userId);
    }

    /**
     * 解析state参数获取userId
     */
    public Long parseState(String state) {
        return StateUtil.parseState(state);
    }

    /**
     * 处理OAuth回调（支持PKCE）
     */
    public void handleCallback(Long userId, String code, String codeVerifier) {
        try {
            // 1. 调用Node.js微服务换取Token
            String url = geminiServiceUrl + "/api/gemini/auth/callback";
            Map<String, String> request = new HashMap<>();
            request.put("code", code);

            // ✅ 传递codeVerifier（PKCE流程必需）
            if (codeVerifier != null && !codeVerifier.isEmpty()) {
                request.put("codeVerifier", codeVerifier);
                log.info("🔐 使用PKCE模式: codeVerifier已提供");
            }

            ResponseEntity<Map> response = restTemplate.postForEntity(url, request, Map.class);

            if (response.getStatusCode() != HttpStatus.OK || response.getBody() == null) {
                throw new RuntimeException("OAuth回调失败");
            }

            Map<String, Object> responseBody = response.getBody();
            Map<String, Object> tokens = (Map<String, Object>) responseBody.get("tokens");
            Map<String, Object> userInfo = (Map<String, Object>) responseBody.get("userInfo");

            // 2. 加密并保存Token
            GeminiOAuthConfig config = getOrCreateConfig(userId);
            config.setAccessToken(AESUtil.encrypt((String) tokens.get("access_token")));
            config.setRefreshToken(AESUtil.encrypt((String) tokens.get("refresh_token")));

            // 计算过期时间
            Long expiryDate = ((Number) tokens.get("expiry_date")).longValue();
            config.setExpiresAt(LocalDateTime.now().plusSeconds((expiryDate - System.currentTimeMillis()) / 1000));

            config.setEmail((String) userInfo.get("email"));
            config.setName((String) userInfo.get("name"));
            config.setPicture((String) userInfo.get("picture"));
            config.setEnabled(true);

            if (config.getId() == null) {
                oauthConfigMapper.insert(config);
            } else {
                oauthConfigMapper.updateById(config);
            }

            log.info("✅ OAuth授权成功: userId={}, email={}", userId, config.getEmail());
        } catch (Exception e) {
            log.error("处理OAuth回调失败", e);
            throw new RuntimeException("授权失败: " + e.getMessage());
        }
    }

    /**
     * 获取可用模型列表
     */
    public Map<String, List<String>> getAvailableModels(Long userId) {
        try {
            GeminiOAuthConfig config = getValidConfig(userId);
            String accessToken = AESUtil.decrypt(config.getAccessToken());

            // 调用Node.js微服务获取模型列表
            String url = geminiServiceUrl + "/api/gemini/models";

            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", "Bearer " + accessToken);
            HttpEntity<Void> entity = new HttpEntity<>(headers);

            ResponseEntity<Map> response = restTemplate.exchange(url, HttpMethod.GET, entity, Map.class);

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                return (Map<String, List<String>>) response.getBody().get("models");
            }

            throw new RuntimeException("获取模型列表失败");
        } catch (Exception e) {
            log.error("获取模型列表失败", e);
            throw new RuntimeException("获取模型列表失败: " + e.getMessage());
        }
    }

    /**
     * 保存模型配置
     */
    public void saveModelConfig(Long userId, String textModel, String imageModel) {
        GeminiOAuthConfig config = getValidConfig(userId);
        config.setTextModel(textModel);
        config.setImageModel(imageModel);
        oauthConfigMapper.updateById(config);

        log.info("✅ 模型配置已保存: userId={}, textModel={}, imageModel={}",
                userId, textModel, imageModel);
    }

    /**
     * 撤销授权
     */
    public void revokeAuth(Long userId) {
        try {
            GeminiOAuthConfig config = getValidConfig(userId);
            String accessToken = AESUtil.decrypt(config.getAccessToken());

            // 调用Node.js微服务撤销授权
            String url = geminiServiceUrl + "/api/gemini/auth/revoke";
            Map<String, String> request = new HashMap<>();
            request.put("token", accessToken);

            restTemplate.postForEntity(url, request, Map.class);

            // 删除本地配置
            oauthConfigMapper.deleteById(config.getId());

            log.info("✅ 授权已撤销: userId={}", userId);
        } catch (Exception e) {
            log.error("撤销授权失败", e);
            throw new RuntimeException("撤销授权失败: " + e.getMessage());
        }
    }

    /**
     * 获取或创建OAuth配置
     */
    private GeminiOAuthConfig getOrCreateConfig(Long userId) {
        LambdaQueryWrapper<GeminiOAuthConfig> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(GeminiOAuthConfig::getUserId, userId);

        GeminiOAuthConfig config = oauthConfigMapper.selectOne(wrapper);
        if (config == null) {
            config = new GeminiOAuthConfig();
            config.setUserId(userId);
        }

        return config;
    }

    /**
     * 获取有效的OAuth配置
     */
    private GeminiOAuthConfig getValidConfig(Long userId) {
        GeminiOAuthConfig config = getOrCreateConfig(userId);

        if (config.getId() == null || !config.getEnabled()) {
            throw new RuntimeException("未授权或授权已禁用，请先进行OAuth授权");
        }

        // 检查Token是否过期
        if (config.getExpiresAt() != null && config.getExpiresAt().isBefore(LocalDateTime.now())) {
            // TODO: 实现Token自动刷新
            throw new RuntimeException("Token已过期，请重新授权");
        }

        return config;
    }

    /**
     * 获取OAuth状态
     */
    public Map<String, Object> getOAuthStatus(Long userId) {
        Map<String, Object> status = new HashMap<>();

        GeminiOAuthConfig config = getOrCreateConfig(userId);

        if (config.getId() == null || !config.getEnabled()) {
            status.put("authorized", false);
            return status;
        }

        status.put("authorized", true);
        status.put("email", config.getEmail());
        status.put("name", config.getName());
        status.put("picture", config.getPicture());
        status.put("textModel", config.getTextModel());
        status.put("imageModel", config.getImageModel());
        status.put("expiresAt", config.getExpiresAt());

        return status;
    }
}
