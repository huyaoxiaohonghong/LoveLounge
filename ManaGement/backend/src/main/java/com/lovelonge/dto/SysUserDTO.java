package com.lovelonge.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 用户表单 DTO
 */
@Data
public class SysUserDTO {

    private Long id;

    @NotBlank(message = "用户名不能为空")
    private String username;

    private String password;

    private String nickname;

    private String avatar;

    private String email;

    private String phone;

    private Integer status;

    /**
     * 角色ID列表
     */
    private Long[] roleIds;
}
