package com.lovelonge.controller;

import com.lovelonge.common.PageResult;
import com.lovelonge.common.Result;
import com.lovelonge.entity.CmsFile;
import com.lovelonge.service.CmsFileService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * 文件管理控制器
 */
@Tag(name = "文件管理")
@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class CmsFileController {

    private final CmsFileService fileService;

    @Operation(summary = "文件列表")
    @GetMapping
    @PreAuthorize("@ss.hasPermission('content:file:list')")
    public Result<PageResult<CmsFile>> list(
            @RequestParam(defaultValue = "1") Integer current,
            @RequestParam(defaultValue = "10") Integer size) {
        return Result.success(fileService.getPage(current, size));
    }

    @Operation(summary = "上传文件")
    @PostMapping("/upload")
    @PreAuthorize("@ss.hasPermission('content:file:add')")
    public Result<CmsFile> upload(@RequestParam("file") MultipartFile file) {
        return Result.success(fileService.upload(file));
    }

    @Operation(summary = "删除文件")
    @DeleteMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:file:delete')")
    public Result<Void> delete(@PathVariable Long id) {
        fileService.delete(id);
        return Result.success();
    }
}
