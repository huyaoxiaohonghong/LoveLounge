package com.lovelonge.controller;

import com.lovelonge.common.PageResult;
import com.lovelonge.common.Result;
import com.lovelonge.service.MpUserService;
import com.lovelonge.vo.MpUserVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * 小程序用户管理控制器（管理后台使用）
 */
@Tag(name = "小程序用户管理")
@RestController
@RequestMapping("/api/mp-users")
@RequiredArgsConstructor
public class MpUserManageController {

    private final MpUserService mpUserService;

    @Operation(summary = "小程序用户列表")
    @GetMapping
    @PreAuthorize("@ss.hasPermission('mp:user:list')")
    public Result<PageResult<MpUserVO>> list(
            @RequestParam(defaultValue = "1") Integer current,
            @RequestParam(defaultValue = "10") Integer size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer status) {
        return Result.success(mpUserService.getPage(current, size, keyword, status));
    }

    @Operation(summary = "获取用户详情")
    @GetMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('mp:user:query')")
    public Result<MpUserVO> getById(@PathVariable Long id) {
        return Result.success(mpUserService.getDetailById(id));
    }

    @Operation(summary = "禁用/启用用户")
    @PutMapping("/{id}/status")
    @PreAuthorize("@ss.hasPermission('mp:user:edit')")
    public Result<Void> updateStatus(
            @PathVariable Long id,
            @RequestParam Integer status) {
        mpUserService.updateStatus(id, status);
        return Result.success();
    }

    @Operation(summary = "删除用户")
    @DeleteMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('mp:user:delete')")
    public Result<Void> delete(@PathVariable Long id) {
        mpUserService.deleteUser(id);
        return Result.success();
    }
}
