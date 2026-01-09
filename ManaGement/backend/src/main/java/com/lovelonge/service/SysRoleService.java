package com.lovelonge.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.lovelonge.common.PageResult;
import com.lovelonge.entity.SysRole;

import java.util.List;

/**
 * 角色服务接口
 */
public interface SysRoleService extends IService<SysRole> {

    /**
     * 分页查询角色
     */
    PageResult<SysRole> getPage(Integer current, Integer size, String name, String code, Integer status);

    /**
     * 获取所有启用的角色
     */
    List<SysRole> listAllEnabled();

    /**
     * 创建角色
     */
    void createRole(SysRole role);

    /**
     * 更新角色
     */
    void updateRole(SysRole role);

    /**
     * 删除角色
     */
    void deleteRole(Long id);

    /**
     * 修改角色状态
     */
    void updateRoleStatus(Long id, Integer status);

    /**
     * 获取角色菜单ID列表
     */
    List<Long> getRoleMenuIds(Long roleId);

    /**
     * 分配角色菜单权限
     */
    void assignRoleMenus(Long roleId, List<Long> menuIds);
}
