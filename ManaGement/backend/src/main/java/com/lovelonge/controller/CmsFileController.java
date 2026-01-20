package com.lovelonge.controller;

import com.lovelonge.common.PageResult;
import com.lovelonge.common.Result;
import com.lovelonge.dto.FileUploadResultDTO;
import com.lovelonge.service.CmsFileService;
import com.lovelonge.vo.FileStatsVO;
import com.lovelonge.vo.FileVO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.util.List;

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
    public Result<PageResult<FileVO>> list(
            @RequestParam(defaultValue = "1") Integer current,
            @RequestParam(defaultValue = "10") Integer size,
            @Parameter(description = "文件类型过滤(如: image, video)") @RequestParam(required = false) String type,
            @Parameter(description = "存储类型过滤(local, bitiful)") @RequestParam(required = false) String storageType) {
        return Result.success(fileService.getPage(current, size, type, storageType));
    }

    @Operation(summary = "获取文件详情")
    @GetMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:file:list')")
    public Result<FileVO> getById(@PathVariable Long id) {
        return Result.success(fileService.getById(id));
    }

    @Operation(summary = "上传文件")
    @PostMapping("/upload")
    @PreAuthorize("@ss.hasPermission('content:file:add')")
    public Result<FileUploadResultDTO> upload(@RequestParam("file") MultipartFile file) {
        return Result.success(fileService.upload(file));
    }

    @Operation(summary = "批量上传文件")
    @PostMapping("/upload/batch")
    @PreAuthorize("@ss.hasPermission('content:file:add')")
    public Result<List<FileUploadResultDTO>> uploadBatch(@RequestParam("files") List<MultipartFile> files) {
        return Result.success(fileService.uploadBatch(files));
    }

    @Operation(summary = "删除文件")
    @DeleteMapping("/{id}")
    @PreAuthorize("@ss.hasPermission('content:file:delete')")
    public Result<Void> delete(@PathVariable Long id) {
        fileService.delete(id);
        return Result.success();
    }

    @Operation(summary = "批量删除文件")
    @DeleteMapping("/batch")
    @PreAuthorize("@ss.hasPermission('content:file:delete')")
    public Result<Void> deleteBatch(@RequestBody List<Long> ids) {
        fileService.deleteBatch(ids);
        return Result.success();
    }

    @Operation(summary = "批量删除文件(POST方式)")
    @PostMapping("/batch-delete")
    @PreAuthorize("@ss.hasPermission('content:file:delete')")
    public Result<Void> batchDelete(@RequestBody List<Long> ids) {
        fileService.deleteBatch(ids);
        return Result.success();
    }

    @Operation(summary = "获取文件统计信息")
    @GetMapping("/stats")
    @PreAuthorize("@ss.hasPermission('content:file:list')")
    public Result<FileStatsVO> getStats() {
        return Result.success(fileService.getStats());
    }

    @Operation(summary = "获取文件预签名URL")
    @GetMapping("/{id}/presigned-url")
    @PreAuthorize("@ss.hasPermission('content:file:list')")
    public Result<String> getPresignedUrl(
            @PathVariable Long id,
            @Parameter(description = "有效时长(分钟)") @RequestParam(defaultValue = "60") Integer minutes) {
        return Result.success(fileService.getPresignedUrl(id, Duration.ofMinutes(minutes)));
    }

    @Operation(summary = "获取图片处理URL")
    @GetMapping("/{id}/image-url")
    @PreAuthorize("@ss.hasPermission('content:file:list')")
    public Result<String> getImageProcessUrl(
            @PathVariable Long id,
            @Parameter(description = "缩放宽度") @RequestParam(required = false) Integer width,
            @Parameter(description = "缩放高度") @RequestParam(required = false) Integer height,
            @Parameter(description = "输出格式(webp, jpg, png)") @RequestParam(required = false) String format) {
        return Result.success(fileService.getImageProcessUrl(id, width, height, format));
    }

    @Operation(summary = "AI生成图片")
    @PostMapping("/generate-image")
    @PreAuthorize("@ss.hasPermission('content:file:add')")
    public Result<FileUploadResultDTO> generateImage(@RequestBody java.util.Map<String, String> request) {
        String prompt = request.get("prompt");
        if (prompt == null || prompt.isBlank()) {
            return Result.error("请输入图片描述");
        }
        return Result.success(fileService.generateAndSaveImage(prompt));
    }
}
