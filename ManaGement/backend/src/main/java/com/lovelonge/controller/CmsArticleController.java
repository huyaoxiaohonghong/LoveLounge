package com.lovelonge.controller;

import com.lovelonge.common.PageResult;
import com.lovelonge.common.Result;
import com.lovelonge.dto.CmsArticleDTO;
import com.lovelonge.entity.CmsArticle;
import com.lovelonge.service.CmsArticleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * 文章管理控制器
 */
@Tag(name = "文章管理")
@RestController
@RequestMapping("/api/articles")
@RequiredArgsConstructor
public class CmsArticleController {

    private final CmsArticleService articleService;

    @Operation(summary = "文章列表")
    @GetMapping
    @PreAuthorize("@ss.hasPermission('content:article:list')")
    public Result<PageResult<CmsArticle>> list(
            @RequestParam(defaultValue = "1") Integer current,
            @RequestParam(defaultValue = "10") Integer size,
            @RequestParam(required = false) String title,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Integer status) {
        return Result.success(articleService.getPage(current, size, title, categoryId, status));
    }

    @Operation(summary = "文章详情")
    @GetMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:article:query')")
    public Result<CmsArticle> getById(@PathVariable Long id) {
        return Result.success(articleService.getById(id));
    }

    @Operation(summary = "创建文章")
    @PostMapping
    @PreAuthorize("@ss.hasPermission('content:article:add')")
    public Result<Void> create(@Valid @RequestBody CmsArticleDTO dto) {
        articleService.createArticle(dto);
        return Result.success();
    }

    @Operation(summary = "更新文章")
    @PutMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:article:edit')")
    public Result<Void> update(@PathVariable Long id, @Valid @RequestBody CmsArticleDTO dto) {
        dto.setId(id);
        articleService.updateArticle(dto);
        return Result.success();
    }

    @Operation(summary = "删除文章")
    @DeleteMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:article:delete')")
    public Result<Void> delete(@PathVariable Long id) {
        articleService.deleteArticle(id);
        return Result.success();
    }

    @Operation(summary = "发布文章")
    @PutMapping("/{id}/publish")
    @PreAuthorize("@ss.hasPermission('content:article:edit')")
    public Result<Void> publish(@PathVariable Long id) {
        articleService.publishArticle(id);
        return Result.success();
    }
}
