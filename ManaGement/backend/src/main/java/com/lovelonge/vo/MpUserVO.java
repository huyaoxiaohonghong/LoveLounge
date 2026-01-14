package com.lovelonge.vo;

import lombok.Data;

/**
 * 小程序用户信息 VO
 */
@Data
public class MpUserVO {

    /**
     * 用户ID（内部）
     */
    private Long id;

    /**
     * 区块链风格唯一ID
     */
    private String uniqueId;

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
     * 邮箱
     */
    private String email;

    /**
     * 性别
     */
    private Integer gender;
}
