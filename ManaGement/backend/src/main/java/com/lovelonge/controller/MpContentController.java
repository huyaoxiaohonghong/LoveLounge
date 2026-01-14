package com.lovelonge.controller;

import com.lovelonge.common.PageResult;
import com.lovelonge.common.Result;
import com.lovelonge.entity.CmsArticle;
import com.lovelonge.entity.CmsCategory;
import com.lovelonge.service.MpContentService;
import com.lovelonge.vo.ArticleDetailVO;
import com.lovelonge.vo.ArticleVO;
import com.lovelonge.vo.CategoryVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 小程序内容接口
 */
@Tag(name = "小程序-内容")
@RestController
@RequestMapping("/api/mp/content")
@RequiredArgsConstructor
public class MpContentController {

    private final MpContentService mpContentService;

    @Operation(summary = "获取已发布文章列表")
    @GetMapping("/articles")
    public Result<PageResult<ArticleVO>> getArticles(
            @RequestParam(defaultValue = "1") Integer current,
            @RequestParam(defaultValue = "10") Integer size,
            @RequestParam(required = false) Long categoryId) {
        return Result.success(mpContentService.getPublishedArticles(current, size, categoryId));
    }

    @Operation(summary = "获取文章详情")
    @GetMapping("/articles/{id}")
    public Result<ArticleDetailVO> getArticleDetail(@PathVariable Long id) {
        return Result.success(mpContentService.getArticleDetail(id));
    }

    @Operation(summary = "获取分类列表")
    @GetMapping("/categories")
    public Result<List<CategoryVO>> getCategories() {
        return Result.success(mpContentService.getActiveCategories());
    }

    @Operation(summary = "获取推荐文章")
    @GetMapping("/articles/recommend")
    public Result<List<ArticleVO>> getRecommendArticles(
            @RequestParam(defaultValue = "5") Integer limit) {
        return Result.success(mpContentService.getRecommendArticles(limit));
    }
}
