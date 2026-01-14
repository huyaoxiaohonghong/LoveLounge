package com.lovelonge.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.lovelonge.common.PageResult;
import com.lovelonge.entity.SysRole;
import com.lovelonge.entity.SysRoleMenu;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.SysRoleMapper;
import com.lovelonge.mapper.SysRoleMenuMapper;
import com.lovelonge.service.SysRoleService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 角色服务实现
 */
@Service
@RequiredArgsConstructor
public class SysRoleServiceImpl extends ServiceImpl<SysRoleMapper, SysRole> implements SysRoleService {

    private final SysRoleMenuMapper roleMenuMapper;

    @Override
    public PageResult<SysRole> getPage(Integer current, Integer size, String name, String code, Integer status) {
        LambdaQueryWrapper<SysRole> wrapper = new LambdaQueryWrapper<>();
        wrapper.like(StringUtils.hasText(name), SysRole::getName, name)
                .like(StringUtils.hasText(code), SysRole::getCode, code)
                .eq(status != null, SysRole::getStatus, status)
                .orderByDesc(SysRole::getCreateTime);

        Page<SysRole> page = page(new Page<>(current, size), wrapper);
        return new PageResult<>(page.getCurrent(), page.getSize(), page.getTotal(), page.getRecords());
    }

    @Override
    public List<SysRole> listAllEnabled() {
        return list(new LambdaQueryWrapper<SysRole>()
                .eq(SysRole::getStatus, 1)
                .orderByAsc(SysRole::getId));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void createRole(SysRole role) {
        // 检查角色编码是否已存在
        long count = count(new LambdaQueryWrapper<SysRole>()
                .eq(SysRole::getCode, role.getCode()));
        if (count > 0) {
            throw new BusinessException("角色编码已存在");
        }

        role.setCreateTime(LocalDateTime.now());
        role.setUpdateTime(LocalDateTime.now());
        save(role);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateRole(SysRole role) {
        SysRole existing = getById(role.getId());
        if (existing == null) {
            throw new BusinessException("角色不存在");
        }

        // 检查角色编码是否已被其他角色使用
        long count = count(new LambdaQueryWrapper<SysRole>()
                .eq(SysRole::getCode, role.getCode())
                .ne(SysRole::getId, role.getId()));
        if (count > 0) {
            throw new BusinessException("角色编码已存在");
        }

        role.setUpdateTime(LocalDateTime.now());
        updateById(role);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteRole(Long id) {
        SysRole role = getById(id);
        if (role == null) {
            throw new BusinessException("角色不存在");
        }

        // 删除角色
        removeById(id);
        // 删除角色菜单关联
        roleMenuMapper.deleteByRoleId(id);
    }

    @Override
    public void updateRoleStatus(Long id, Integer status) {
        SysRole role = getById(id);
        if (role == null) {
            throw new BusinessException("角色不存在");
        }

        role.setStatus(status);
        role.setUpdateTime(LocalDateTime.now());
        updateById(role);
    }

    @Override
    public List<Long> getRoleMenuIds(Long roleId) {
        return roleMenuMapper.selectMenuIdsByRoleId(roleId);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void assignRoleMenus(Long roleId, List<Long> menuIds) {
        SysRole role = getById(roleId);
        if (role == null) {
            throw new BusinessException("角色不存在");
        }

        // 先删除原有关联
        roleMenuMapper.deleteByRoleId(roleId);

        // 再批量插入新关联
        if (menuIds != null && !menuIds.isEmpty()) {
            for (Long menuId : menuIds) {
                SysRoleMenu roleMenu = new SysRoleMenu();
                roleMenu.setRoleId(roleId);
                roleMenu.setMenuId(menuId);
                roleMenuMapper.insert(roleMenu);
            }
        }
    }
}
