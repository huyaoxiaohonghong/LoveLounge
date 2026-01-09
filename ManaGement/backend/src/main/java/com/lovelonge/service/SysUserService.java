package com.lovelonge.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.lovelonge.common.PageResult;
import com.lovelonge.dto.SysUserDTO;
import com.lovelonge.entity.SysRole;
import com.lovelonge.entity.SysUser;

import java.util.List;

/**
 * 用户服务接口
 */
public interface SysUserService extends IService<SysUser> {

    /**
     * 分页查询用户
     */
    PageResult<SysUser> getPage(Integer current, Integer size, String username, String phone, Integer status,
            Long roleId);

    /**
     * 创建用户
     */
    void createUser(SysUserDTO dto);

    /**
     * 更新用户
     */
    void updateUser(SysUserDTO dto);

    /**
     * 删除用户
     */
    void deleteUser(Long id);

    /**
     * 批量删除用户
     */
    void batchDeleteUsers(List<Long> ids);

    /**
     * 修改用户状态
     */
    void updateUserStatus(Long id, Integer status);

    /**
     * 重置密码
     */
    void resetPassword(Long id, String password);

    /**
     * 获取用户角色
     */
    List<SysRole> getUserRoles(Long userId);

    /**
     * 分配用户角色
     */
    void assignUserRoles(Long userId, List<Long> roleIds);
}
