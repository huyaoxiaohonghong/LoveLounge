package com.lovelonge.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 小程序登录请求 DTO
 */
@Data
public class MpLoginDTO {

    /**
     * 微信 wx.login() 返回的 code
     */
    @NotBlank(message = "code不能为空")
    private String code;
}
