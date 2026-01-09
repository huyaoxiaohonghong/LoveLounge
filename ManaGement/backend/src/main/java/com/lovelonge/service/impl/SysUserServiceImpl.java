package com.lovelonge.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.lovelonge.common.PageResult;
import com.lovelonge.dto.SysUserDTO;
import com.lovelonge.entity.SysRole;
import com.lovelonge.entity.SysUser;
import com.lovelonge.entity.SysUserRole;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.exception.ErrorCode;
import com.lovelonge.mapper.SysRoleMapper;
import com.lovelonge.mapper.SysUserMapper;
import com.lovelonge.mapper.SysUserRoleMapper;
import com.lovelonge.service.SysUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * 用户服务实现
 */
@Service
@RequiredArgsConstructor
public class SysUserServiceImpl extends ServiceImpl<SysUserMapper, SysUser> implements SysUserService {

    private final PasswordEncoder passwordEncoder;
    private final SysUserRoleMapper userRoleMapper;
    private final SysRoleMapper roleMapper;

    @Override
    public PageResult<SysUser> getPage(Integer current, Integer size, String username, String phone, Integer status,
            Long roleId) {
        Page<SysUser> page = new Page<>(current, size);

        LambdaQueryWrapper<SysUser> wrapper = new LambdaQueryWrapper<>();
        wrapper.like(StrUtil.isNotBlank(username), SysUser::getUsername, username)
                .like(StrUtil.isNotBlank(phone), SysUser::getPhone, phone)
                .eq(status != null, SysUser::getStatus, status)
                .orderByDesc(SysUser::getCreateTime);

        // TODO: 如果需要按角色筛选，需要联表查询

        Page<SysUser> result = this.page(page, wrapper);

        // 查询每个用户的角色
        List<SysUser> records = result.getRecords();
        for (SysUser user : records) {
            user.setPassword(null);
            user.setRoles(getUserRoles(user.getId()));
        }

        return PageResult.of(result.getCurrent(), result.getSize(), result.getTotal(), records);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void createUser(SysUserDTO dto) {
        // 检查用户名是否存在
        SysUser existUser = baseMapper.selectByUsername(dto.getUsername());
        if (existUser != null) {
            throw new BusinessException(ErrorCode.USER_EXISTS);
        }

        SysUser user = new SysUser();
        user.setUsername(dto.getUsername());
        user.setPassword(passwordEncoder.encode(dto.getPassword()));
        user.setNickname(dto.getNickname());
        user.setAvatar(dto.getAvatar());
        user.setEmail(dto.getEmail());
        user.setPhone(dto.getPhone());
        user.setStatus(dto.getStatus() != null ? dto.getStatus() : 1);

        this.save(user);

        // 保存用户角色关联
        if (dto.getRoleIds() != null && dto.getRoleIds().length > 0) {
            assignUserRoles(user.getId(), java.util.Arrays.asList(dto.getRoleIds()));
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateUser(SysUserDTO dto) {
        SysUser user = this.getById(dto.getId());
        if (user == null) {
            throw new BusinessException(ErrorCode.USER_NOT_FOUND);
        }

        user.setNickname(dto.getNickname());
        user.setAvatar(dto.getAvatar());
        user.setEmail(dto.getEmail());
        user.setPhone(dto.getPhone());
        user.setStatus(dto.getStatus());

        this.updateById(user);

        // 更新用户角色关联
        if (dto.getRoleIds() != null) {
            assignUserRoles(dto.getId(), java.util.Arrays.asList(dto.getRoleIds()));
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteUser(Long id) {
        this.removeById(id);
        // 删除用户角色关联
        userRoleMapper.deleteByUserId(id);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void batchDeleteUsers(List<Long> ids) {
        this.removeByIds(ids);
        // 删除用户角色关联
        for (Long id : ids) {
            userRoleMapper.deleteByUserId(id);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateUserStatus(Long id, Integer status) {
        SysUser user = this.getById(id);
        if (user == null) {
            throw new BusinessException(ErrorCode.USER_NOT_FOUND);
        }
        user.setStatus(status);
        this.updateById(user);
    }

    @Override
    public void resetPassword(Long id, String password) {
        SysUser user = this.getById(id);
        if (user == null) {
            throw new BusinessException(ErrorCode.USER_NOT_FOUND);
        }

        user.setPassword(passwordEncoder.encode(password));
        this.updateById(user);
    }

    @Override
    public List<SysRole> getUserRoles(Long userId) {
        List<Long> roleIds = userRoleMapper.selectRoleIdsByUserId(userId);
        if (roleIds == null || roleIds.isEmpty()) {
            return new ArrayList<>();
        }
        return roleMapper.selectBatchIds(roleIds);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void assignUserRoles(Long userId, List<Long> roleIds) {
        // 先删除原有的角色关联
        userRoleMapper.deleteByUserId(userId);

        // 添加新的角色关联
        if (roleIds != null && !roleIds.isEmpty()) {
            for (Long roleId : roleIds) {
                SysUserRole userRole = new SysUserRole();
                userRole.setUserId(userId);
                userRole.setRoleId(roleId);
                userRoleMapper.insert(userRole);
            }
        }
    }
}
