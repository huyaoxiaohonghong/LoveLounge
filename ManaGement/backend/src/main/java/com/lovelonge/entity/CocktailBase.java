package com.lovelonge.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 基酒实体
 */
@Data
@TableName("cocktail_base")
public class CocktailBase {

    @TableId(type = IdType.AUTO)
    private Long id;

    /**
     * 基酒名称
     */
    private String name;

    /**
     * 英文名
     */
    private String nameEn;

    /**
     * 类型: gin/vodka/rum/whiskey/tequila/brandy
     */
    private String type;

    /**
     * 描述
     */
    private String description;

    /**
     * 图标URL
     */
    private String icon;

    /**
     * 颜色代码
     */
    private String color;

    /**
     * 酒精度
     */
    private BigDecimal alcoholContent;

    /**
     * 排序
     */
    private Integer sort;

    /**
     * 状态: 0禁用 1启用
     */
    private Integer status;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;
}
