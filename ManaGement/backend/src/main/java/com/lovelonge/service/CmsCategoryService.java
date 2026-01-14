package com.lovelonge.service;

import com.lovelonge.entity.CmsCategory;
import com.lovelonge.vo.CmsCategoryVO;

import java.util.List;

/**
 * 文章分类服务接口
 */
public interface CmsCategoryService {

    /**
     * 获取分类树
     */
    List<CmsCategoryVO> getCategoryTree();

    /**
     * 获取所有分类（扁平）
     */
    List<CmsCategory> getAllCategories();

    /**
     * 根据ID获取分类
     */
    CmsCategory getById(Long id);

    /**
     * 创建分类
     */
    void create(CmsCategory category);

    /**
     * 更新分类
     */
    void update(CmsCategory category);

    /**
     * 删除分类
     */
    void delete(Long id);
}
