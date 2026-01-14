package com.lovelonge.controller;

import com.lovelonge.common.Result;
import com.lovelonge.dto.MpProfileDTO;
import com.lovelonge.service.MpUserProfileService;
import com.lovelonge.vo.MpUserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

/**
 * 小程序用户资料控制器
 */
@Tag(name = "小程序-用户资料")
@RestController
@RequestMapping("/api/mp/user")
@RequiredArgsConstructor
public class MpUserProfileController {

    private final MpUserProfileService userProfileService;

    @Operation(summary = "更新用户资料")
    @PutMapping("/profile")
    public Result<MpUserVO> updateProfile(
            HttpServletRequest request,
            @Valid @RequestBody MpProfileDTO dto) {
        Long userId = getMpUserId(request);
        MpUserVO userVO = userProfileService.updateProfile(userId, dto);
        return Result.success(userVO);
    }

    @Operation(summary = "上传头像")
    @PostMapping("/avatar")
    public Result<Map<String, String>> uploadAvatar(
            HttpServletRequest request,
            @RequestParam("file") MultipartFile file) {
        Long userId = getMpUserId(request);
        String avatarUrl = userProfileService.uploadAvatar(userId, file);
        return Result.success(Map.of("url", avatarUrl));
    }

    /**
     * 从请求中获取小程序用户ID
     */
    private Long getMpUserId(HttpServletRequest request) {
        String username = (String) request.getAttribute("username");
        if (username != null && username.startsWith("mp:")) {
            return Long.parseLong(username.substring(3));
        }
        throw new RuntimeException("无法获取用户信息");
    }
}
