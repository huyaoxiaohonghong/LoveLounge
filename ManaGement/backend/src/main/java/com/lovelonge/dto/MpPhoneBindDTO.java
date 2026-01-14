package com.lovelonge.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 手机号绑定 DTO
 */
@Data
public class MpPhoneBindDTO {

    /**
     * 微信获取手机号的 code
     */
    @NotBlank(message = "code不能为空")
    private String code;
}
