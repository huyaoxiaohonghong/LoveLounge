package com.lovelonge.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;
import java.time.LocalDateTime;

/**
 * AI 生成记录实体
 */
@Data
@TableName("ai_generation_log")
public class AIGenerationLog {

    @TableId(type = IdType.AUTO)
    private Long id;

    /**
     * 关联的鸡尾酒ID
     */
    private Long cocktailId;

    /**
     * 鸡尾酒名称
     */
    private String cocktailName;

    /**
     * 输入的鸡尾酒描述
     */
    private String inputDescription;

    /**
     * AI 生成的图片提示词
     */
    private String generatedPrompt;

    /**
     * 生成的图片 URL
     */
    private String imageUrl;

    /**
     * 使用的文本模型
     */
    private String textModel;

    /**
     * 使用的图片模型
     */
    private String imageModel;

    /**
     * 文本 API 消耗的 token
     */
    private Integer textTokens;

    /**
     * 生成耗时（毫秒）
     */
    private Integer generationTimeMs;

    /**
     * 状态: 0失败, 1成功
     */
    private Integer status;

    /**
     * 错误信息
     */
    private String errorMessage;

    /**
     * 操作用户ID
     */
    private Long userId;

    /**
     * 创建时间
     */
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;
}
