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
 * 支持自定义 URL 和 Key，测试连接后获取模型列表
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

    @Operation(summary = "测试连接并获取模型列表")
    @PostMapping("/test")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Map<String, Object>> testConnection(@RequestBody Map<String, String> request) {
        String type = request.get("type");
        String baseUrl = request.get("baseUrl");
        String apiKey = request.get("apiKey");
        return Result.success(aiConfigService.testConnection(type, baseUrl, apiKey));
    }

    @Operation(summary = "保存配置")
    @PostMapping("/save")
    @PreAuthorize("@ss.hasPermission('system:config:edit')")
    public Result<Void> saveConfig(@RequestBody Map<String, String> request) {
        String type = request.get("type");
        String baseUrl = request.get("baseUrl");
        String apiKey = request.get("apiKey");
        String model = request.get("model");
        aiConfigService.saveConfig(type, baseUrl, apiKey, model);
        return Result.success();
    }
}
