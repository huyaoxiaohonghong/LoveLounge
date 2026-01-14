package com.lovelonge.vo;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

/**
 * 分类树形VO
 */
@Data
public class CmsCategoryVO {
    private Long id;
    private String name;
    private Long parentId;
    private Integer sort;
    private Integer status;
    private LocalDateTime createTime;
    private List<CmsCategoryVO> children;
}
