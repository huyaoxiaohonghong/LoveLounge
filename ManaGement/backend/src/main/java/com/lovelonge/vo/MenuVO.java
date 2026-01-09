package com.lovelonge.vo;

import lombok.Data;

import java.util.List;

/**
 * 菜单 VO
 */
@Data
public class MenuVO {

    /**
     * 菜单ID
     */
    private Long id;

    /**
     * 父级ID
     */
    private Long parentId;

    /**
     * 菜单名称
     */
    private String name;

    /**
     * 路由路径
     */
    private String path;

    /**
     * 组件路径
     */
    private String component;

    /**
     * 菜单图标
     */
    private String icon;

    /**
     * 菜单类型
     */
    private Integer type;

    /**
     * 权限标识
     */
    private String permission;

    /**
     * 排序
     */
    private Integer sort;

    /**
     * 是否可见
     */
    private Integer visible;

    /**
     * 子菜单
     */
    private List<MenuVO> children;
}
