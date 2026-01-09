package com.lovelonge.common;

/**
 * 系统常量
 */
public class Constants {

    private Constants() {
    }

    /**
     * 登录用户 Redis Key 前缀
     */
    public static final String LOGIN_USER_KEY = "login:user:";

    /**
     * 验证码 Redis Key 前缀
     */
    public static final String CAPTCHA_KEY = "captcha:";

    /**
     * Token 有效期（秒）
     */
    public static final long TOKEN_EXPIRE_TIME = 86400L;

    /**
     * 超级管理员角色编码
     */
    public static final String SUPER_ADMIN = "admin";

    /**
     * 菜单类型：目录
     */
    public static final int MENU_TYPE_DIR = 0;

    /**
     * 菜单类型：菜单
     */
    public static final int MENU_TYPE_MENU = 1;

    /**
     * 菜单类型：按钮
     */
    public static final int MENU_TYPE_BUTTON = 2;

    /**
     * 状态：启用
     */
    public static final int STATUS_ENABLE = 1;

    /**
     * 状态：禁用
     */
    public static final int STATUS_DISABLE = 0;
}
