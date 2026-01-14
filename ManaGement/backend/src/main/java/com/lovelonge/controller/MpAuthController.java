package com.lovelonge.controller;

import com.lovelonge.common.Result;
import com.lovelonge.dto.MpLoginDTO;
import com.lovelonge.dto.MpRegisterDTO;
import com.lovelonge.service.MpAuthService;
import com.lovelonge.vo.MpUserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * 小程序认证控制器
 */
@Tag(name = "小程序认证")
@RestController
@RequestMapping("/api/mp/auth")
@RequiredArgsConstructor
public class MpAuthController {

    private final MpAuthService mpAuthService;

    @Operation(summary = "用户注册")
    @PostMapping("/register")
    public Result<Map<String, Object>> register(@Valid @RequestBody MpRegisterDTO dto) {
        Map<String, Object> result = mpAuthService.register(dto);
        return Result.success(result);
    }

    @Operation(summary = "用户登录")
    @PostMapping("/login")
    public Result<Map<String, Object>> login(@Valid @RequestBody MpLoginDTO dto) {
        Map<String, Object> result = mpAuthService.login(dto);
        return Result.success(result);
    }

    @Operation(summary = "获取用户信息")
    @GetMapping("/info")
    public Result<MpUserVO> getUserInfo(HttpServletRequest request) {
        Long userId = getMpUserId(request);
        MpUserVO userInfo = mpAuthService.getUserInfo(userId);
        return Result.success(userInfo);
    }

    @Operation(summary = "更新用户信息")
    @PutMapping("/info")
    public Result<Void> updateUserInfo(
            HttpServletRequest request,
            @RequestParam(required = false) String nickname,
            @RequestParam(required = false) String avatar) {
        Long userId = getMpUserId(request);
        mpAuthService.updateUserInfo(userId, nickname, avatar);
        return Result.success();
    }

    /**
     * 从请求中获取小程序用户ID
     */
    private Long getMpUserId(HttpServletRequest request) {
        // 从 JWT 中解析的用户名格式为 "mp:userId"
        String username = (String) request.getAttribute("username");
        if (username != null && username.startsWith("mp:")) {
            return Long.parseLong(username.substring(3));
        }
        throw new RuntimeException("无法获取用户信息");
    }
}
