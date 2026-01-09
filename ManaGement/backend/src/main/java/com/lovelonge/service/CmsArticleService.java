package com.lovelonge.service;

import com.baomidou.mybatisplus.extension.service.IService;
import com.lovelonge.common.PageResult;
import com.lovelonge.dto.CmsArticleDTO;
import com.lovelonge.entity.CmsArticle;

/**
 * 文章服务接口
 */
public interface CmsArticleService extends IService<CmsArticle> {

    /**
     * 分页查询文章
     */
    PageResult<CmsArticle> getPage(Integer current, Integer size, String title, Long categoryId, Integer status);

    /**
     * 创建文章
     */
    void createArticle(CmsArticleDTO dto);

    /**
     * 更新文章
     */
    void updateArticle(CmsArticleDTO dto);

    /**
     * 删除文章
     */
    void deleteArticle(Long id);

    /**
     * 发布文章
     */
    void publishArticle(Long id);
}
