package com.lovelonge.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.lovelonge.common.PageResult;
import com.lovelonge.dto.CmsArticleDTO;
import com.lovelonge.entity.CmsArticle;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.exception.ErrorCode;
import com.lovelonge.mapper.CmsArticleMapper;
import com.lovelonge.security.LoginUser;
import com.lovelonge.service.CmsArticleService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 文章服务实现
 */
@Service
@RequiredArgsConstructor
public class CmsArticleServiceImpl extends ServiceImpl<CmsArticleMapper, CmsArticle> implements CmsArticleService {

    @Override
    public PageResult<CmsArticle> getPage(Integer current, Integer size, String title, Long categoryId,
            Integer status) {
        Page<CmsArticle> page = new Page<>(current, size);

        LambdaQueryWrapper<CmsArticle> wrapper = new LambdaQueryWrapper<>();
        wrapper.like(StrUtil.isNotBlank(title), CmsArticle::getTitle, title)
                .eq(categoryId != null, CmsArticle::getCategoryId, categoryId)
                .eq(status != null, CmsArticle::getStatus, status)
                .orderByDesc(CmsArticle::getIsTop)
                .orderByDesc(CmsArticle::getCreateTime);

        Page<CmsArticle> result = this.page(page, wrapper);

        return PageResult.of(result.getCurrent(), result.getSize(), result.getTotal(), result.getRecords());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void createArticle(CmsArticleDTO dto) {
        LoginUser loginUser = (LoginUser) SecurityContextHolder.getContext().getAuthentication().getPrincipal();

        CmsArticle article = new CmsArticle();
        article.setTitle(dto.getTitle());
        article.setSummary(dto.getSummary());
        article.setContent(dto.getContent());
        article.setCover(dto.getCover());
        article.setCategoryId(dto.getCategoryId());
        article.setAuthorId(loginUser.getUserId());
        article.setViewCount(0);
        article.setStatus(dto.getStatus() != null ? dto.getStatus() : 0);
        article.setIsTop(dto.getIsTop() != null ? dto.getIsTop() : 0);

        this.save(article);

        // TODO: 保存文章标签关联
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateArticle(CmsArticleDTO dto) {
        CmsArticle article = this.getById(dto.getId());
        if (article == null) {
            throw new BusinessException(ErrorCode.ARTICLE_NOT_FOUND);
        }

        article.setTitle(dto.getTitle());
        article.setSummary(dto.getSummary());
        article.setContent(dto.getContent());
        article.setCover(dto.getCover());
        article.setCategoryId(dto.getCategoryId());
        article.setStatus(dto.getStatus());
        article.setIsTop(dto.getIsTop());

        this.updateById(article);

        // TODO: 更新文章标签关联
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteArticle(Long id) {
        this.removeById(id);
        // TODO: 删除文章标签关联
    }

    @Override
    public void publishArticle(Long id) {
        CmsArticle article = this.getById(id);
        if (article == null) {
            throw new BusinessException(ErrorCode.ARTICLE_NOT_FOUND);
        }

        article.setStatus(1);
        this.updateById(article);
    }
}
