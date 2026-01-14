package com.lovelonge.vo;

import lombok.Data;

/**
 * 分类 VO
 */
@Data
public class CategoryVO {

    /**
     * 分类ID
     */
    private Long id;

    /**
     * 分类名称
     */
    private String name;

    /**
     * 父级ID
     */
    private Long parentId;

    /**
     * 排序
     */
    private Integer sort;

    /**
     * 文章数量
     */
    private Integer articleCount;
}
