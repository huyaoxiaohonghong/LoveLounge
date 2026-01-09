package com.lovelonge.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

/**
 * 文章表单 DTO
 */
@Data
public class CmsArticleDTO {

    private Long id;

    @NotBlank(message = "标题不能为空")
    private String title;

    private String summary;

    private String content;

    private String cover;

    private Long categoryId;

    private Integer status;

    private Integer isTop;

    /**
     * 标签ID列表
     */
    private Long[] tagIds;
}
