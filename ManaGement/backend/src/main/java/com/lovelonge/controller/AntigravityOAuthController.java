package com.lovelonge.controller;

import com.lovelonge.service.GeminiOAuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

/**
 * Google Antigravity OAuth回调控制器
 * 处理来自Antigravity的OAuth重定向（/oauth-callback）
 */
@Slf4j
@RestController
@RequiredArgsConstructor
public class AntigravityOAuthController {

    private final GeminiOAuthService geminiOAuthService;

    /**
     * 处理OAuth回调（Google Antigravity专用）
     * 重定向URI: http://localhost:51121/oauth-callback
     */
    @GetMapping("/oauth-callback")
    public void handleAntigravityOAuthCallback(
            @RequestParam("code") String code,
            @RequestParam(value = "state", required = false) String state,
            HttpServletResponse response) throws IOException {
        try {
            log.info("📥 收到Antigravity OAuth回调: code={}, state={}",
                    code.substring(0, Math.min(10, code.length())) + "...", state);

            // 从state中解析userId
            Long userId = geminiOAuthService.parseState(state);

            // 处理回调并保存到数据库（非PKCE模式：Antigravity没有codeVerifier）
            geminiOAuthService.handleCallback(userId, code, null);

            log.info("✅ Antigravity OAuth授权成功: userId={}", userId);

            // 重定向到前端成功页面
            response.sendRedirect("http://localhost:5173/system/ai-config?oauth=success");
        } catch (Exception e) {
            log.error("❌ 处理Antigravity OAuth回调失败", e);
            // 重定向到前端错误页面
            response.sendRedirect("http://localhost:5173/system/ai-config?oauth=error&message=" + e.getMessage());
        }
    }
}
