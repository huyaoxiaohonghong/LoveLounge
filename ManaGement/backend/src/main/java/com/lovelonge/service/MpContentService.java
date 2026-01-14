package com.lovelonge.service;

import com.lovelonge.common.PageResult;
import com.lovelonge.vo.ArticleDetailVO;
import com.lovelonge.vo.ArticleVO;
import com.lovelonge.vo.CategoryVO;

import java.util.List;

/**
 * 小程序内容服务接口
 */
public interface MpContentService {

    /**
     * 获取已发布文章分页列表
     *
     * @param current    当前页
     * @param size       每页大小
     * @param categoryId 分类ID（可选）
     * @return 文章分页列表
     */
    PageResult<ArticleVO> getPublishedArticles(Integer current, Integer size, Long categoryId);

    /**
     * 获取文章详情（同时增加浏览量）
     *
     * @param id 文章ID
     * @return 文章详情
     */
    ArticleDetailVO getArticleDetail(Long id);

    /**
     * 获取启用的分类列表
     *
     * @return 分类列表
     */
    List<CategoryVO> getActiveCategories();

    /**
     * 获取推荐文章
     *
     * @param limit 数量限制
     * @return 推荐文章列表
     */
    List<ArticleVO> getRecommendArticles(Integer limit);
}
