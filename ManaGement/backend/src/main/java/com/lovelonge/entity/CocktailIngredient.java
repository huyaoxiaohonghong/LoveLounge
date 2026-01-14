package com.lovelonge.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 配料实体
 */
@Data
@TableName("cocktail_ingredient")
public class CocktailIngredient {

    @TableId(type = IdType.AUTO)
    private Long id;

    /**
     * 配料名称
     */
    private String name;

    /**
     * 英文名
     */
    private String nameEn;

    /**
     * 类型: juice/syrup/soda/fruit/herb/other
     */
    private String type;

    /**
     * 描述
     */
    private String description;

    /**
     * 颜色代码
     */
    private String color;

    /**
     * 图标URL
     */
    private String icon;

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
