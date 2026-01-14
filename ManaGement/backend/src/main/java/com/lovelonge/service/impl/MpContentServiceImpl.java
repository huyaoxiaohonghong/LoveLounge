package com.lovelonge.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.lovelonge.common.PageResult;
import com.lovelonge.entity.CmsArticle;
import com.lovelonge.entity.CmsCategory;
import com.lovelonge.entity.SysUser;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.CmsArticleMapper;
import com.lovelonge.mapper.CmsCategoryMapper;
import com.lovelonge.mapper.SysUserMapper;
import com.lovelonge.service.MpContentService;
import com.lovelonge.vo.ArticleDetailVO;
import com.lovelonge.vo.ArticleVO;
import com.lovelonge.vo.CategoryVO;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 小程序内容服务实现
 */
@Service
@RequiredArgsConstructor
public class MpContentServiceImpl implements MpContentService {

    private final CmsArticleMapper articleMapper;
    private final CmsCategoryMapper categoryMapper;
    private final SysUserMapper userMapper;

    @Override
    public PageResult<ArticleVO> getPublishedArticles(Integer current, Integer size, Long categoryId) {
        Page<CmsArticle> page = new Page<>(current, size);

        LambdaQueryWrapper<CmsArticle> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(CmsArticle::getStatus, 1) // 只查询已发布的
                .eq(categoryId != null, CmsArticle::getCategoryId, categoryId)
                .orderByDesc(CmsArticle::getIsTop)
                .orderByDesc(CmsArticle::getCreateTime);

        Page<CmsArticle> result = articleMapper.selectPage(page, wrapper);

        // 获取分类名称映射
        Map<Long, String> categoryMap = getCategoryNameMap();

        // 转换为 VO
        List<ArticleVO> voList = result.getRecords().stream()
                .map(article -> {
                    ArticleVO vo = new ArticleVO();
                    BeanUtils.copyProperties(article, vo);
                    vo.setCategoryName(categoryMap.getOrDefault(article.getCategoryId(), "未分类"));
                    return vo;
                })
                .collect(Collectors.toList());

        return PageResult.of(result.getCurrent(), result.getSize(), result.getTotal(), voList);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public ArticleDetailVO getArticleDetail(Long id) {
        CmsArticle article = articleMapper.selectById(id);
        if (article == null || article.getStatus() != 1) {
            throw new BusinessException("文章不存在或未发布");
        }

        // 增加浏览量
        article.setViewCount(article.getViewCount() + 1);
        articleMapper.updateById(article);

        // 转换为 VO
        ArticleDetailVO vo = new ArticleDetailVO();
        BeanUtils.copyProperties(article, vo);

        // 获取分类名称
        if (article.getCategoryId() != null) {
            CmsCategory category = categoryMapper.selectById(article.getCategoryId());
            if (category != null) {
                vo.setCategoryName(category.getName());
            }
        }

        // 获取作者昵称
        if (article.getAuthorId() != null) {
            SysUser author = userMapper.selectById(article.getAuthorId());
            if (author != null) {
                vo.setAuthorName(author.getNickname());
            }
        }

        return vo;
    }

    @Override
    public List<CategoryVO> getActiveCategories() {
        LambdaQueryWrapper<CmsCategory> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(CmsCategory::getStatus, 1)
                .orderByAsc(CmsCategory::getSort);

        List<CmsCategory> categories = categoryMapper.selectList(wrapper);

        // 统计每个分类的文章数量
        Map<Long, Long> articleCountMap = getArticleCountByCategory();

        return categories.stream()
                .map(category -> {
                    CategoryVO vo = new CategoryVO();
                    BeanUtils.copyProperties(category, vo);
                    vo.setArticleCount(articleCountMap.getOrDefault(category.getId(), 0L).intValue());
                    return vo;
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<ArticleVO> getRecommendArticles(Integer limit) {
        LambdaQueryWrapper<CmsArticle> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(CmsArticle::getStatus, 1)
                .orderByDesc(CmsArticle::getIsTop)
                .orderByDesc(CmsArticle::getViewCount)
                .last("LIMIT " + limit);

        List<CmsArticle> articles = articleMapper.selectList(wrapper);

        Map<Long, String> categoryMap = getCategoryNameMap();

        return articles.stream()
                .map(article -> {
                    ArticleVO vo = new ArticleVO();
                    BeanUtils.copyProperties(article, vo);
                    vo.setCategoryName(categoryMap.getOrDefault(article.getCategoryId(), "未分类"));
                    return vo;
                })
                .collect(Collectors.toList());
    }

    /**
     * 获取分类ID到名称的映射
     */
    private Map<Long, String> getCategoryNameMap() {
        List<CmsCategory> categories = categoryMapper.selectList(null);
        return categories.stream()
                .collect(Collectors.toMap(CmsCategory::getId, CmsCategory::getName, (a, b) -> a));
    }

    /**
     * 统计每个分类的已发布文章数量
     */
    private Map<Long, Long> getArticleCountByCategory() {
        LambdaQueryWrapper<CmsArticle> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(CmsArticle::getStatus, 1);
        List<CmsArticle> articles = articleMapper.selectList(wrapper);

        return articles.stream()
                .filter(a -> a.getCategoryId() != null)
                .collect(Collectors.groupingBy(CmsArticle::getCategoryId, Collectors.counting()));
    }
}
