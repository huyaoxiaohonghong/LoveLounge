package com.lovelonge.controller;

import com.lovelonge.common.PageResult;
import com.lovelonge.common.Result;
import com.lovelonge.entity.SysRole;
import com.lovelonge.service.SysRoleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * 角色管理控制器
 */
@Tag(name = "角色管理")
@RestController
@RequestMapping("/api/roles")
@RequiredArgsConstructor
public class SysRoleController {

    private final SysRoleService roleService;

    @Operation(summary = "角色列表（分页）")
    @GetMapping
    @PreAuthorize("@ss.hasPermission('system:role:list')")
    public Result<PageResult<SysRole>> list(
            @RequestParam(defaultValue = "1") Integer current,
            @RequestParam(defaultValue = "10") Integer size,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String code,
            @RequestParam(required = false) Integer status) {
        return Result.success(roleService.getPage(current, size, name, code, status));
    }

    @Operation(summary = "获取所有角色")
    @GetMapping("/all")
    public Result<List<SysRole>> listAll() {
        return Result.success(roleService.listAllEnabled());
    }

    @Operation(summary = "角色详情")
    @GetMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('system:role:query')")
    public Result<SysRole> getById(@PathVariable Long id) {
        return Result.success(roleService.getById(id));
    }

    @Operation(summary = "创建角色")
    @PostMapping
    @PreAuthorize("@ss.hasPermission('system:role:add')")
    public Result<Void> create(@RequestBody SysRole role) {
        roleService.createRole(role);
        return Result.success();
    }

    @Operation(summary = "更新角色")
    @PutMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('system:role:edit')")
    public Result<Void> update(@PathVariable Long id, @RequestBody SysRole role) {
        role.setId(id);
        roleService.updateRole(role);
        return Result.success();
    }

    @Operation(summary = "删除角色")
    @DeleteMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('system:role:delete')")
    public Result<Void> delete(@PathVariable Long id) {
        roleService.deleteRole(id);
        return Result.success();
    }

    @Operation(summary = "修改角色状态")
    @PutMapping("/{id}/status")
    @PreAuthorize("@ss.hasPermission('system:role:edit')")
    public Result<Void> updateStatus(@PathVariable Long id, @RequestBody Map<String, Integer> params) {
        Integer status = params.get("status");
        roleService.updateRoleStatus(id, status);
        return Result.success();
    }

    @Operation(summary = "获取角色菜单权限")
    @GetMapping("/{id}/menus")
    @PreAuthorize("@ss.hasPermission('system:role:query')")
    public Result<List<Long>> getRoleMenus(@PathVariable Long id) {
        return Result.success(roleService.getRoleMenuIds(id));
    }

    @Operation(summary = "分配角色菜单权限")
    @PutMapping("/{id}/menus")
    @PreAuthorize("@ss.hasPermission('system:role:edit')")
    public Result<Void> assignMenus(@PathVariable Long id, @RequestBody Map<String, List<Long>> params) {
        List<Long> menuIds = params.get("menuIds");
        roleService.assignRoleMenus(id, menuIds);
        return Result.success();
    }
}
