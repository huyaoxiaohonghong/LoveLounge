package com.lovelonge.entity;

import com.baomidou.mybatisplus.annotation.*;
import com.baomidou.mybatisplus.extension.handlers.JacksonTypeHandler;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 鸡尾酒创作实体
 */
@Data
@TableName(value = "cocktail_creation", autoResultMap = true)
public class CocktailCreation {

    @TableId(type = IdType.AUTO)
    private Long id;

    /**
     * 创作者ID
     */
    private Long userId;

    /**
     * 鸡尾酒名称
     */
    private String name;

    /**
     * 描述/故事
     */
    private String description;

    /**
     * 基酒ID
     */
    private Long baseId;

    /**
     * 配料列表 JSON
     */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private List<IngredientItem> ingredients;

    /**
     * AI生成的图片URL
     */
    private String imageUrl;

    /**
     * 生成图片的Prompt
     */
    private String imagePrompt;

    /**
     * 关联的恋爱卡片ID
     */
    private Long loveCardId;

    /**
     * 点赞数
     */
    private Integer likeCount;

    /**
     * 浏览数
     */
    private Integer viewCount;

    /**
     * 状态: 0隐藏 1显示
     */
    private Integer status;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updateTime;

    /**
     * 基酒名称（非数据库字段）
     */
    @TableField(exist = false)
    private String baseName;

    /**
     * 创作者昵称（非数据库字段）
     */
    @TableField(exist = false)
    private String creatorNickname;

    /**
     * 配料项
     */
    @Data
    public static class IngredientItem {
        private Long id;
        private Integer amount;
        private String unit;
        private String name; // 配料名称（查询时填充）
    }
}
