package com.lovelonge.util;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

/**
 * OAuth State参数工具类
 */
public class StateUtil {

    /**
     * 生成state参数（userId的base64编码）
     */
    public static String generateState(Long userId) {
        String data = userId + ":" + System.currentTimeMillis();
        return Base64.getUrlEncoder().encodeToString(data.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * 解析state参数获取userId
     */
    public static Long parseState(String state) {
        try {
            String decoded = new String(Base64.getUrlDecoder().decode(state), StandardCharsets.UTF_8);
            String[] parts = decoded.split(":");
            return Long.parseLong(parts[0]);
        } catch (Exception e) {
            throw new RuntimeException("Invalid state parameter", e);
        }
    }
}
