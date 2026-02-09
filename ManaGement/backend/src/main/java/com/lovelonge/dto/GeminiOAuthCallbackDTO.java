package com.lovelonge.dto;

import lombok.Data;

/**
 * Gemini OAuth回调DTO
 */
@Data
public class GeminiOAuthCallbackDTO {
    /**
     * 授权码
     */
    private String code;

    /**
     * PKCE验证器
     */
    private String codeVerifier;
}
