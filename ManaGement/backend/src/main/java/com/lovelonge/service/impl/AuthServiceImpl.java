package com.lovelonge.service.impl;

import cn.hutool.core.bean.BeanUtil;
import com.lovelonge.dto.LoginDTO;
import com.lovelonge.entity.SysMenu;
import com.lovelonge.mapper.SysMenuMapper;
import com.lovelonge.security.JwtTokenProvider;
import com.lovelonge.security.LoginUser;
import com.lovelonge.service.AuthService;
import com.lovelonge.vo.LoginUserVO;
import com.lovelonge.vo.MenuVO;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

/**
 * 认证服务实现
 */
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final SysMenuMapper menuMapper;
    private final RedisTemplate<String, Object> redisTemplate;

    @Override
    public String login(LoginDTO loginDTO) {
        // 认证
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginDTO.getUsername(),
                        loginDTO.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);

        // 生成 Token
        String token = jwtTokenProvider.generateToken(authentication);

        // 缓存登录用户
        LoginUser loginUser = (LoginUser) authentication.getPrincipal();
        redisTemplate.opsForValue().set(
                "login:user:" + loginUser.getUsername(),
                loginUser,
                24,
                TimeUnit.HOURS);

        return token;
    }

    @Override
    public LoginUserVO getUserInfo() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        LoginUser loginUser = (LoginUser) authentication.getPrincipal();

        LoginUserVO vo = new LoginUserVO();
        vo.setUserId(loginUser.getUserId());
        vo.setUsername(loginUser.getUsername());
        vo.setNickname(loginUser.getNickname());
        vo.setAvatar(loginUser.getAvatar());
        vo.setRoles(loginUser.getRoles());
        vo.setPermissions(loginUser.getPermissions());

        // 查询菜单
        List<SysMenu> menus;
        if (loginUser.getRoles().contains("admin")) {
            // 管理员查询所有菜单
            menus = menuMapper.selectList(null);
        } else {
            menus = menuMapper.selectMenusByUserId(loginUser.getUserId());
        }

        // 构建菜单树
        vo.setMenus(buildMenuTree(menus));

        return vo;
    }

    @Override
    public void logout() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof LoginUser loginUser) {
            redisTemplate.delete("login:user:" + loginUser.getUsername());
        }
        SecurityContextHolder.clearContext();
    }

    /**
     * 构建菜单树
     */
    private List<MenuVO> buildMenuTree(List<SysMenu> menus) {
        // 过滤按钮类型
        List<SysMenu> menuList = menus.stream()
                .filter(m -> m.getType() != 2)
                .sorted(Comparator.comparingInt(SysMenu::getSort))
                .toList();

        // 转换为 VO
        List<MenuVO> voList = menuList.stream()
                .map(m -> {
                    MenuVO vo = new MenuVO();
                    BeanUtil.copyProperties(m, vo);
                    return vo;
                })
                .toList();

        // 构建树形结构
        Map<Long, MenuVO> menuMap = voList.stream()
                .collect(Collectors.toMap(MenuVO::getId, m -> m));

        List<MenuVO> tree = new ArrayList<>();
        for (MenuVO menu : voList) {
            if (menu.getParentId() == 0) {
                tree.add(menu);
            } else {
                MenuVO parent = menuMap.get(menu.getParentId());
                if (parent != null) {
                    if (parent.getChildren() == null) {
                        parent.setChildren(new ArrayList<>());
                    }
                    parent.getChildren().add(menu);
                }
            }
        }

        return tree;
    }
}
