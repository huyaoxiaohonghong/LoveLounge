package com.lovelonge.security;

import com.lovelonge.entity.SysMenu;
import com.lovelonge.entity.SysUser;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.exception.ErrorCode;
import com.lovelonge.mapper.SysMenuMapper;
import com.lovelonge.mapper.SysUserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 用户详情服务实现
 */
@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {

    private final SysUserMapper userMapper;
    private final SysMenuMapper menuMapper;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        // 查询用户
        SysUser user = userMapper.selectByUsername(username);
        if (user == null) {
            throw new UsernameNotFoundException("用户不存在: " + username);
        }

        // 检查状态
        if (user.getStatus() == 0) {
            throw new BusinessException(ErrorCode.USER_DISABLED);
        }

        // 查询角色
        Set<String> roles = userMapper.selectRolesByUserId(user.getId());

        // 查询权限
        Set<String> permissions = new HashSet<>();
        if (roles.contains("admin")) {
            // 管理员拥有所有权限
            permissions.add("*:*:*");
        } else {
            // 查询用户菜单权限
            List<SysMenu> menus = menuMapper.selectMenusByUserId(user.getId());
            permissions = menus.stream()
                    .map(SysMenu::getPermission)
                    .filter(p -> p != null && !p.isEmpty())
                    .collect(Collectors.toSet());
        }

        return new LoginUser(user, permissions, roles);
    }
}
