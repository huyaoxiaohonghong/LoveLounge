package com.lovelonge.controller;

import com.lovelonge.common.Result;
import com.lovelonge.dto.LoginDTO;
import com.lovelonge.entity.SysUser;
import com.lovelonge.mapper.SysUserMapper;
import com.lovelonge.service.AuthService;
import com.lovelonge.vo.LoginUserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

/**
 * 认证控制器
 */
@Tag(name = "认证管理")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final SysUserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    @Operation(summary = "用户登录")
    @PostMapping("/login")
    public Result<Map<String, String>> login(@Valid @RequestBody LoginDTO loginDTO) {
        String token = authService.login(loginDTO);
        return Result.success(Map.of("token", token));
    }

    @Operation(summary = "获取用户信息")
    @GetMapping("/info")
    public Result<LoginUserVO> getUserInfo() {
        return Result.success(authService.getUserInfo());
    }

    @Operation(summary = "用户登出")
    @PostMapping("/logout")
    public Result<Void> logout() {
        authService.logout();
        return Result.success();
    }

    /**
     * 调试接口 - 验证密码 (生产环境请删除)
     */
    @Operation(summary = "调试-验证密码")
    @GetMapping("/debug")
    public Result<Map<String, Object>> debug(@RequestParam String username, @RequestParam String password) {
        Map<String, Object> result = new HashMap<>();

        SysUser user = userMapper.selectByUsername(username);
        if (user == null) {
            result.put("error", "用户不存在");
            return Result.success(result);
        }

        result.put("username", user.getUsername());
        result.put("dbPassword", user.getPassword());
        result.put("inputPassword", password);
        result.put("encodedInput", passwordEncoder.encode(password));
        result.put("matches", passwordEncoder.matches(password, user.getPassword()));

        return Result.success(result);
    }

    /**
     * 调试接口 - 重置密码 (生产环境请删除)
     */
    @Operation(summary = "调试-重置密码")
    @PostMapping("/debug/reset")
    public Result<String> resetAdminPassword() {
        String newPassword = "admin123";
        String encoded = passwordEncoder.encode(newPassword);

        SysUser user = userMapper.selectByUsername("admin");
        if (user != null) {
            user.setPassword(encoded);
            userMapper.updateById(user);
            return Result.success("密码已重置为: admin123, 加密后: " + encoded);
        }
        return Result.error("admin用户不存在");
    }
}
