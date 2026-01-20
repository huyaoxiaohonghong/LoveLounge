package com.lovelonge.entity;

import com.baomidou.mybatisplus.annotation.TableName;
import com.lovelonge.common.BaseEntity;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 文件实体
 */
@Data
@EqualsAndHashCode(callSuper = true)
@TableName("cms_file")
public class CmsFile extends BaseEntity {

    /**
     * 文件名
     */
    private String name;

    /**
     * 原始文件名
     */
    private String originalName;

    /**
     * 文件路径
     */
    private String path;

    /**
     * 访问URL
     */
    private String url;

    /**
     * 文件大小（字节）
     */
    private Long size;

    /**
     * 文件类型
     */
    private String type;

    /**
     * 存储类型: local, bitiful
     */
    private String storageType;
}
