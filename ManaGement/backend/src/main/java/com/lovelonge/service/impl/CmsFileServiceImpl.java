package com.lovelonge.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.lovelonge.common.PageResult;
import com.lovelonge.dto.FileUploadResultDTO;
import com.lovelonge.entity.CmsFile;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.mapper.CmsFileMapper;
import com.lovelonge.service.CmsFileService;
import com.lovelonge.service.SpringAIService;
import com.lovelonge.service.StorageService;
import com.lovelonge.vo.FileStatsVO;
import com.lovelonge.vo.FileVO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * 文件服务实现
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CmsFileServiceImpl implements CmsFileService {

    private final CmsFileMapper fileMapper;
    private final StorageService storageService;
    private final SpringAIService springAIService;

    @Value("${storage.type:local}")
    private String storageType;

    @Value("${storage.bitiful.base-url:}")
    private String bitifulBaseUrl;

    @Override
    public PageResult<FileVO> getPage(Integer current, Integer size, String type, String storageType) {
        Page<CmsFile> page = new Page<>(current, size);

        LambdaQueryWrapper<CmsFile> wrapper = new LambdaQueryWrapper<CmsFile>()
                .like(type != null && !type.isEmpty(), CmsFile::getType, type)
                .eq(storageType != null && !storageType.isEmpty(), CmsFile::getStorageType, storageType)
                .orderByDesc(CmsFile::getCreateTime);

        Page<CmsFile> result = fileMapper.selectPage(page, wrapper);

        // 转换为 VO
        List<FileVO> voList = result.getRecords().stream()
                .map(this::toFileVO)
                .toList();

        return new PageResult<>(result.getTotal(), result.getCurrent(), result.getSize(), voList);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public FileUploadResultDTO upload(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BusinessException("文件不能为空");
        }

        String originalFilename = file.getOriginalFilename();
        String extension = originalFilename != null && originalFilename.contains(".")
                ? originalFilename.substring(originalFilename.lastIndexOf("."))
                : "";

        // 生成文件 Key: 年/月/日/UUID.ext
        String datePrefix = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
        String newFileName = UUID.randomUUID().toString().replace("-", "") + extension;
        String key = datePrefix + "/" + newFileName;

        try {
            // 使用存储服务上传文件
            String fileUrl = storageService.upload(
                    file.getInputStream(),
                    key,
                    file.getContentType(),
                    file.getSize());

            // 保存记录
            CmsFile cmsFile = new CmsFile();
            cmsFile.setName(newFileName);
            cmsFile.setOriginalName(originalFilename);
            cmsFile.setPath(key);
            cmsFile.setUrl(fileUrl);
            cmsFile.setSize(file.getSize());
            cmsFile.setType(file.getContentType());
            cmsFile.setStorageType(storageType);

            fileMapper.insert(cmsFile);

            return toUploadResult(cmsFile);
        } catch (IOException e) {
            log.error("文件上传失败", e);
            throw new BusinessException("文件上传失败");
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public List<FileUploadResultDTO> uploadBatch(List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            throw new BusinessException("请选择要上传的文件");
        }

        List<FileUploadResultDTO> results = new ArrayList<>();
        for (MultipartFile file : files) {
            if (!file.isEmpty()) {
                results.add(upload(file));
            }
        }
        return results;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void delete(Long id) {
        CmsFile file = fileMapper.selectById(id);
        if (file != null) {
            // 使用存储服务删除文件
            try {
                storageService.delete(file.getPath());
            } catch (Exception e) {
                log.warn("存储文件删除失败: {}", file.getPath());
            }

            fileMapper.deleteById(id);
        }
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteBatch(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return;
        }
        for (Long id : ids) {
            delete(id);
        }
    }

    @Override
    public FileVO getById(Long id) {
        CmsFile file = fileMapper.selectById(id);
        if (file == null) {
            throw new BusinessException("文件不存在");
        }
        return toFileVO(file);
    }

    @Override
    public String getPresignedUrl(Long id, Duration duration) {
        CmsFile file = fileMapper.selectById(id);
        if (file == null) {
            throw new BusinessException("文件不存在");
        }
        return storageService.getPresignedUrl(file.getPath(), duration);
    }

    @Override
    public FileStatsVO getStats() {
        Long totalFiles = fileMapper.selectCount(new LambdaQueryWrapper<>());
        Long totalSize = fileMapper.sumTotalSize();
        Long localFiles = fileMapper.countByStorageType("local");
        Long bitifulFiles = fileMapper.countByStorageType("bitiful");
        Long imageFiles = fileMapper.countImageFiles();
        Long videoFiles = fileMapper.countVideoFiles();
        Long otherFiles = totalFiles - imageFiles - videoFiles;

        return FileStatsVO.builder()
                .totalFiles(totalFiles)
                .totalSize(totalSize)
                .totalSizeFormatted(formatFileSize(totalSize))
                .localFiles(localFiles)
                .bitifulFiles(bitifulFiles)
                .imageFiles(imageFiles)
                .videoFiles(videoFiles)
                .otherFiles(otherFiles)
                .build();
    }

    @Override
    public String getImageProcessUrl(Long id, Integer width, Integer height, String format) {
        CmsFile file = fileMapper.selectById(id);
        if (file == null) {
            throw new BusinessException("文件不存在");
        }

        // 只有 Bitiful 存储且是图片类型才支持图片处理
        if (!"bitiful".equals(file.getStorageType())) {
            return file.getUrl();
        }

        if (file.getType() == null || !file.getType().startsWith("image/")) {
            return file.getUrl();
        }

        // 构建 Bitiful CoreIX 图片处理 URL
        StringBuilder params = new StringBuilder();

        if (width != null || height != null) {
            params.append("x-btt-thumb=");
            if (width != null) {
                params.append("w:").append(width);
            }
            if (height != null) {
                if (width != null)
                    params.append(",");
                params.append("h:").append(height);
            }
        }

        if (format != null && !format.isEmpty()) {
            if (params.length() > 0)
                params.append("&");
            params.append("x-btt-format=").append(format);
        }

        if (params.length() == 0) {
            return file.getUrl();
        }

        return file.getUrl() + "?" + params;
    }

    /**
     * 转换为文件上传结果 DTO
     */
    private FileUploadResultDTO toUploadResult(CmsFile file) {
        return FileUploadResultDTO.builder()
                .id(file.getId())
                .name(file.getName())
                .originalName(file.getOriginalName())
                .url(file.getUrl())
                .size(file.getSize())
                .type(file.getType())
                .storageType(file.getStorageType())
                .build();
    }

    /**
     * 转换为文件 VO
     */
    private FileVO toFileVO(CmsFile file) {
        String thumbnailUrl = null;

        // 如果是 Bitiful 存储的图片，生成缩略图 URL
        if ("bitiful".equals(file.getStorageType())
                && file.getType() != null
                && file.getType().startsWith("image/")) {
            thumbnailUrl = file.getUrl() + "?x-btt-thumb=w:200,h:200";
        }

        return FileVO.builder()
                .id(file.getId())
                .name(file.getName())
                .originalName(file.getOriginalName())
                .path(file.getPath())
                .url(file.getUrl())
                .thumbnailUrl(thumbnailUrl)
                .size(file.getSize())
                .sizeFormatted(formatFileSize(file.getSize()))
                .type(file.getType())
                .storageType(file.getStorageType())
                .createTime(file.getCreateTime())
                .build();
    }

    /**
     * 格式化文件大小
     */
    private String formatFileSize(Long size) {
        if (size == null || size == 0) {
            return "0 B";
        }

        final String[] units = { "B", "KB", "MB", "GB", "TB" };
        int digitGroups = (int) (Math.log10(size) / Math.log10(1024));
        digitGroups = Math.min(digitGroups, units.length - 1);

        return String.format("%.2f %s", size / Math.pow(1024, digitGroups), units[digitGroups]);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public FileUploadResultDTO generateAndSaveImage(String prompt) {
        try {
            // 使用 Spring AI 服务生成图片
            String imageUrl = springAIService.generateImage(prompt);

            if (imageUrl == null || imageUrl.isEmpty()) {
                throw new BusinessException("AI生成图片失败");
            }

            // 下载图片并保存到存储
            byte[] imageData = downloadImage(imageUrl);

            // 生成文件名
            String datePrefix = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy/MM/dd"));
            String newFileName = "ai_" + UUID.randomUUID().toString().replace("-", "") + ".png";
            String key = datePrefix + "/" + newFileName;

            // 上传到存储服务
            java.io.ByteArrayInputStream inputStream = new java.io.ByteArrayInputStream(imageData);
            String savedUrl = storageService.upload(inputStream, key, "image/png", imageData.length);

            // 保存记录
            CmsFile cmsFile = new CmsFile();
            cmsFile.setName(newFileName);
            cmsFile.setOriginalName("AI生成图片_" + System.currentTimeMillis() + ".png");
            cmsFile.setPath(key);
            cmsFile.setUrl(savedUrl);
            cmsFile.setSize((long) imageData.length);
            cmsFile.setType("image/png");
            cmsFile.setStorageType(storageType);

            fileMapper.insert(cmsFile);

            return toUploadResult(cmsFile);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("AI生成图片失败", e);
            throw new BusinessException("AI生成图片失败: " + e.getMessage());
        }
    }

    /**
     * 下载图片
     */
    private byte[] downloadImage(String imageUrl) {
        try {
            java.net.URL url = new java.net.URI(imageUrl).toURL();
            java.net.HttpURLConnection connection = (java.net.HttpURLConnection) url.openConnection();
            connection.setConnectTimeout(30000);
            connection.setReadTimeout(30000);
            connection.setRequestMethod("GET");

            try (java.io.InputStream in = connection.getInputStream();
                    java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192];
                int bytesRead;
                while ((bytesRead = in.read(buffer)) != -1) {
                    out.write(buffer, 0, bytesRead);
                }
                return out.toByteArray();
            }
        } catch (Exception e) {
            log.error("下载图片失败: {}", imageUrl, e);
            throw new BusinessException("下载图片失败");
        }
    }
}
