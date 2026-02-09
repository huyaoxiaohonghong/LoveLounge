package com.lovelonge.controller;

import com.lovelonge.common.Result;
import com.lovelonge.dto.GeminiOAuthCallbackDTO;
import com.lovelonge.dto.ModelConfigSaveDTO;
import com.lovelonge.security.LoginUser;
import com.lovelonge.service.GeminiOAuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Map;

/**
 * Gemini OAuth认证控制器
 */
@Slf4j
@Tag(name = "Gemini OAuth认证")
@RestController
@RequestMapping("/api/gemini/oauth")
@RequiredArgsConstructor
public class GeminiOAuthController {

    private final GeminiOAuthService geminiOAuthService;

    @Operation(summary = "获取OAuth授权URL（PKCE模式）")
    @GetMapping("/auth-url")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Map<String, String>> getAuthUrl(@AuthenticationPrincipal LoginUser loginUser) {
        try {
            // 生成state参数（userId的base64编码）
            String state = geminiOAuthService.generateState(loginUser.getUserId());

            // ✅ 调用Service获取完整的PKCE数据
            Map<String, String> oauthData = geminiOAuthService.getAuthUrl(state);

            // 添加state到返回数据
            oauthData.put("state", state);

            log.info("🔐 生成PKCE授权数据: userId={}, hasCodeVerifier={}",
                    loginUser.getUserId(),
                    oauthData.containsKey("codeVerifier"));

            return Result.success(oauthData);
        } catch (Exception e) {
            log.error("获取授权URL失败", e);
            return Result.error(500, "获取授权URL失败: " + e.getMessage());
        }
    }

    @Operation(summary = "处理OAuth回调（Google重定向）")
    @GetMapping("/callback")
    public void handleOAuthCallback(
            @RequestParam("code") String code,
            @RequestParam(value = "state", required = false) String state,
            HttpServletResponse response) throws IOException {
        try {
            log.info("📥 收到OAuth回调: code={}, state={}", code.substring(0, 10) + "...", state);

            // 从state中解析userId
            Long userId = geminiOAuthService.parseState(state);

            // 处理回调并保存到数据库（非PKCE模式：没有codeVerifier）
            geminiOAuthService.handleCallback(userId, code, null);

            log.info("✅ OAuth授权成功: userId={}", userId);

            // 重定向到前端成功页面
            response.sendRedirect("http://localhost:5173/system/ai-config?oauth=success");
        } catch (Exception e) {
            log.error("❌ 处理OAuth回调失败", e);
            // 重定向到前端错误页面
            response.sendRedirect("http://localhost:5173/system/ai-config?oauth=error&message=" + e.getMessage());
        }
    }

    @Operation(summary = "处理OAuth回调（前端手动提交）")
    @PostMapping("/callback")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Void> handleManualCallback(
            @AuthenticationPrincipal LoginUser loginUser,
            @RequestBody GeminiOAuthCallbackDTO dto) {
        try {
            log.info("📥 收到前端提交的授权码: userId={}, code={}, hasVerifier={}",
                    loginUser.getUserId(),
                    dto.getCode().substring(0, Math.min(10, dto.getCode().length())) + "...",
                    dto.getCodeVerifier() != null);

            // ✅ 处理回调并保存到数据库（传递codeVerifier）
            geminiOAuthService.handleCallback(loginUser.getUserId(), dto.getCode(), dto.getCodeVerifier());

            log.info("✅ 手动授权成功: userId={}", loginUser.getUserId());

            return Result.success();
        } catch (Exception e) {
            log.error("❌ 处理手动授权失败", e);
            return Result.error(500, "授权失败: " + e.getMessage());
        }
    }

    @Operation(summary = "获取可用模型列表")
    @GetMapping("/models")
    @PreAuthorize("@ss.hasPermission('system:config:query')")
    public Result<Map<String, List<String>>> getModels(
            @AuthenticationPrincipal LoginUser loginUser) {
        try {
            Map<String, List<String>> models = geminiOAuthService.getAvailableModels(loginUser.getUserId());
            return Result.success(models);
        } catch (Exception e) {
            log.error("获取模型列表失败", e);
            return Result.error(500, "获取模型列表失败: " + e.getMessage());
        }
    }

    @Operation(summary = "保存模型配置")
    @PostMapping("/save-models")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Void> saveModels(
            @AuthenticationPrincipal LoginUser loginUser,
            @RequestBody ModelConfigSaveDTO dto) {
        try {
            geminiOAuthService.saveModelConfig(
                    loginUser.getUserId(),
                    dto.getTextModel(),
                    dto.getImageModel());
            return Result.success();
        } catch (Exception e) {
            log.error("保存模型配置失败", e);
            return Result.error(500, "保存失败: " + e.getMessage());
        }
    }

    @Operation(summary = "撤销授权")
    @DeleteMapping("/revoke")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Void> revokeAuth(@AuthenticationPrincipal LoginUser loginUser) {
        try {
            geminiOAuthService.revokeAuth(loginUser.getUserId());
            return Result.success();
        } catch (Exception e) {
            log.error("撤销授权失败", e);
            return Result.error(500, "撤销授权失败: " + e.getMessage());
        }
    }

    @Operation(summary = "获取OAuth授权状态")
    @GetMapping("/status")
    @PreAuthorize("@ss.hasPermission('system:config:query')")
    public Result<Map<String, Object>> getOAuthStatus(
            @AuthenticationPrincipal LoginUser loginUser) {
        try {
            Map<String, Object> status = geminiOAuthService.getOAuthStatus(loginUser.getUserId());
            return Result.success(status);
        } catch (Exception e) {
            log.error("获取OAuth状态失败", e);
            return Result.error(500, "获取状态失败: " + e.getMessage());
        }
    }
}
