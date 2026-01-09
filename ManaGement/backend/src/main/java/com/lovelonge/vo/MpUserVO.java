package com.lovelonge.vo;

import lombok.Data;

/**
 * 小程序用户信息 VO
 */
@Data
public class MpUserVO {

    /**
     * 用户ID
     */
    private Long id;

    /**
     * openId
     */
    private String openId;

    /**
     * 昵称
     */
    private String nickname;

    /**
     * 头像
     */
    private String avatar;

    /**
     * 手机号
     */
    private String phone;

    /**
     * 性别
     */
    private Integer gender;
}
