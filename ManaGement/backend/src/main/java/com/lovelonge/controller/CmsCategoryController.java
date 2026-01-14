package com.lovelonge.controller;

import com.lovelonge.common.Result;
import com.lovelonge.entity.CmsCategory;
import com.lovelonge.service.CmsCategoryService;
import com.lovelonge.vo.CmsCategoryVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 分类管理控制器
 */
@Tag(name = "分类管理")
@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CmsCategoryController {

    private final CmsCategoryService categoryService;

    @Operation(summary = "分类树")
    @GetMapping
    @PreAuthorize("@ss.hasPermission('content:category:list')")
    public Result<List<CmsCategoryVO>> tree() {
        return Result.success(categoryService.getCategoryTree());
    }

    @Operation(summary = "所有分类（扁平）")
    @GetMapping("/all")
    @PreAuthorize("@ss.hasPermission('content:category:list')")
    public Result<List<CmsCategory>> all() {
        return Result.success(categoryService.getAllCategories());
    }

    @Operation(summary = "分类详情")
    @GetMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:category:query')")
    public Result<CmsCategory> getById(@PathVariable Long id) {
        return Result.success(categoryService.getById(id));
    }

    @Operation(summary = "创建分类")
    @PostMapping
    @PreAuthorize("@ss.hasPermission('content:category:add')")
    public Result<Void> create(@RequestBody CmsCategory category) {
        categoryService.create(category);
        return Result.success();
    }

    @Operation(summary = "更新分类")
    @PutMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:category:edit')")
    public Result<Void> update(@PathVariable Long id, @RequestBody CmsCategory category) {
        category.setId(id);
        categoryService.update(category);
        return Result.success();
    }

    @Operation(summary = "删除分类")
    @DeleteMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:category:delete')")
    public Result<Void> delete(@PathVariable Long id) {
        categoryService.delete(id);
        return Result.success();
    }
}
