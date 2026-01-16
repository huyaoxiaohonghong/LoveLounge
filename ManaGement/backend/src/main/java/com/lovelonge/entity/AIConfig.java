package com.lovelonge.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * AI API 配置实体
 */
@Data
@TableName("ai_config")
public class AIConfig {

    @TableId(type = IdType.AUTO)
    private Long id;

    /**
     * 配置类型: text, image
     */
    private String configType;

    /**
     * API 基础地址
     */
    private String baseUrl;

    /**
     * API Key（加密存储）
     */
    private String apiKey;

    /**
     * 选择的模型
     */
    private String model;

    /**
     * 是否启用
     */
    private Boolean enabled;

    /**
     * 备注
     */
    private String remark;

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
