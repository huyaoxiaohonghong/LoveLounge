package com.lovelonge.controller;

import com.lovelonge.common.Result;
import com.lovelonge.service.AIConfigService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * AI API 配置控制器
 */
@Tag(name = "AI配置管理")
@RestController
@RequestMapping("/api/system/ai-config")
@RequiredArgsConstructor
public class AIConfigController {

    private final AIConfigService aiConfigService;

    @Operation(summary = "获取AI配置")
    @GetMapping
    @PreAuthorize("@ss.hasPermission('system:config:query')")
    public Result<Map<String, Object>> getConfig() {
        return Result.success(aiConfigService.getConfig());
    }

    @Operation(summary = "保存Gemini配置")
    @PostMapping("/gemini")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Void> saveGeminiConfig(@RequestBody Map<String, String> config) {
        aiConfigService.saveGeminiConfig(config.get("apiKey"), config.get("model"));
        return Result.success();
    }

    @Operation(summary = "保存Imagen配置")
    @PostMapping("/imagen")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Void> saveImagenConfig(@RequestBody Map<String, String> config) {
        aiConfigService.saveImagenConfig(config.get("apiKey"), config.get("model"));
        return Result.success();
    }

    @Operation(summary = "测试Gemini连接")
    @PostMapping("/test-gemini")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Map<String, Object>> testGemini() {
        return Result.success(aiConfigService.testGeminiConnection());
    }

    @Operation(summary = "测试Imagen连接")
    @PostMapping("/test-imagen")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Map<String, Object>> testImagen() {
        return Result.success(aiConfigService.testImagenConnection());
    }
}
