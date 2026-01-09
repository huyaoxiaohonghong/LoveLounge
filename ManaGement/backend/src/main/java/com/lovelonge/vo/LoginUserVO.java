package com.lovelonge.vo;

import lombok.Data;

import java.util.List;
import java.util.Set;

/**
 * 登录用户信息 VO
 */
@Data
public class LoginUserVO {

    /**
     * 用户ID
     */
    private Long userId;

    /**
     * 用户名
     */
    private String username;

    /**
     * 昵称
     */
    private String nickname;

    /**
     * 头像
     */
    private String avatar;

    /**
     * 角色列表
     */
    private Set<String> roles;

    /**
     * 权限列表
     */
    private Set<String> permissions;

    /**
     * 菜单列表
     */
    private List<MenuVO> menus;
}
