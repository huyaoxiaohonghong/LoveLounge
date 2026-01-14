package com.lovelonge.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 小程序用户资料更新 DTO
 */
@Data
public class MpProfileDTO {

    /**
     * 昵称
     */
    @Size(min = 1, max = 20, message = "昵称长度应在1-20个字符之间")
    private String nickname;

    /**
     * 头像URL
     */
    private String avatar;

    /**
     * 性别 0-未知 1-男 2-女
     */
    private Integer gender;

    /**
     * 邮箱（可选）
     */
    @Email(message = "邮箱格式不正确")
    private String email;
}
