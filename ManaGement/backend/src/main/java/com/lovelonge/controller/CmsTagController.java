package com.lovelonge.controller;

import com.lovelonge.common.Result;
import com.lovelonge.entity.CmsTag;
import com.lovelonge.service.CmsTagService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 标签管理控制器
 */
@Tag(name = "标签管理")
@RestController
@RequestMapping("/api/tags")
@RequiredArgsConstructor
public class CmsTagController {

    private final CmsTagService tagService;

    @Operation(summary = "标签列表")
    @GetMapping
    @PreAuthorize("@ss.hasPermission('content:tag:list')")
    public Result<List<CmsTag>> list() {
        return Result.success(tagService.getAllTags());
    }

    @Operation(summary = "标签详情")
    @GetMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:tag:query')")
    public Result<CmsTag> getById(@PathVariable Long id) {
        return Result.success(tagService.getById(id));
    }

    @Operation(summary = "创建标签")
    @PostMapping
    @PreAuthorize("@ss.hasPermission('content:tag:add')")
    public Result<Void> create(@RequestBody CmsTag tag) {
        tagService.create(tag);
        return Result.success();
    }

    @Operation(summary = "更新标签")
    @PutMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:tag:edit')")
    public Result<Void> update(@PathVariable Long id, @RequestBody CmsTag tag) {
        tag.setId(id);
        tagService.update(tag);
        return Result.success();
    }

    @Operation(summary = "删除标签")
    @DeleteMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:tag:delete')")
    public Result<Void> delete(@PathVariable Long id) {
        tagService.delete(id);
        return Result.success();
    }
}
