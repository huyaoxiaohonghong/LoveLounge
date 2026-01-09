package com.lovelonge.exception;

import lombok.Getter;

/**
 * 错误码枚举
 */
@Getter
public enum ErrorCode {

    // 通用错误
    SYSTEM_ERROR(500, "系统错误"),
    PARAM_ERROR(400, "参数错误"),

    // 认证相关 401xx
    UNAUTHORIZED(401, "未授权，请先登录"),
    TOKEN_EXPIRED(40101, "Token 已过期"),
    TOKEN_INVALID(40102, "Token 无效"),

    // 权限相关 403xx
    FORBIDDEN(403, "没有权限访问"),

    // 用户相关 1xxxx
    USER_NOT_FOUND(10001, "用户不存在"),
    USER_PASSWORD_ERROR(10002, "用户名或密码错误"),
    USER_DISABLED(10003, "用户已被禁用"),
    USER_EXISTS(10004, "用户名已存在"),

    // 角色相关 2xxxx
    ROLE_NOT_FOUND(20001, "角色不存在"),
    ROLE_CODE_EXISTS(20002, "角色编码已存在"),

    // 菜单相关 3xxxx
    MENU_NOT_FOUND(30001, "菜单不存在"),
    MENU_HAS_CHILDREN(30002, "存在子菜单，不能删除"),

    // 内容相关 4xxxx
    ARTICLE_NOT_FOUND(40001, "文章不存在"),
    CATEGORY_NOT_FOUND(40002, "分类不存在"),
    CATEGORY_HAS_CHILDREN(40003, "存在子分类，不能删除"),
    TAG_NOT_FOUND(40004, "标签不存在"),

    // 文件相关 5xxxx
    FILE_UPLOAD_ERROR(50001, "文件上传失败"),
    FILE_NOT_FOUND(50002, "文件不存在"),
    FILE_TYPE_NOT_ALLOWED(50003, "文件类型不允许");

    private final Integer code;
    private final String message;

    ErrorCode(Integer code, String message) {
        this.code = code;
        this.message = message;
    }
}
