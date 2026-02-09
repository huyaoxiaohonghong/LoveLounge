package com.lovelonge.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * Gemini OAuth配置实体
 */
@Data
@TableName("gemini_oauth_config")
public class GeminiOAuthConfig {

    @TableId(type = IdType.AUTO)
    private Long id;

    /**
     * 用户ID
     */
    private Long userId;

    /**
     * 访问令牌（加密存储）
     */
    private String accessToken;

    /**
     * 刷新令牌（加密存储）
     */
    private String refreshToken;

    /**
     * Token过期时间
     */
    private LocalDateTime expiresAt;

    /**
     * Google邮箱
     */
    private String email;

    /**
     * Google用户名
     */
    private String name;

    /**
     * Google头像
     */
    private String picture;

    /**
     * 文本生成模型
     */
    private String textModel;

    /**
     * 图片生成模型
     */
    private String imageModel;

    /**
     * 是否启用
     */
    private Boolean enabled;

    /**
     * 创建时间
     */
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;

    /**
     * 更新时间
     */
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updateTime;
}
