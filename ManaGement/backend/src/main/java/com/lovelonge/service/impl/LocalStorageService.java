package com.lovelonge.service.impl;

import com.lovelonge.exception.BusinessException;
import com.lovelonge.service.StorageService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;

/**
 * 本地文件存储服务实现
 */
@Slf4j
@Service
@ConditionalOnProperty(name = "storage.type", havingValue = "local", matchIfMissing = true)
public class LocalStorageService implements StorageService {

    @Value("${file.upload-path:./uploads/}")
    private String uploadPath;

    @Value("${file.base-url:/uploads/}")
    private String baseUrl;

    @Override
    public String upload(InputStream inputStream, String key, String contentType, long size) {
        try {
            Path dirPath = Paths.get(uploadPath);
            if (!Files.exists(dirPath)) {
                Files.createDirectories(dirPath);
            }

            Path filePath = dirPath.resolve(key);
            // 确保父目录存在
            Files.createDirectories(filePath.getParent());

            Files.copy(inputStream, filePath, StandardCopyOption.REPLACE_EXISTING);

            log.info("文件上传成功 (本地): path={}", filePath);

            return getUrl(key);
        } catch (IOException e) {
            log.error("文件上传失败 (本地): key={}, error={}", key, e.getMessage());
            throw new BusinessException("文件上传失败: " + e.getMessage());
        }
    }

    @Override
    public void delete(String key) {
        try {
            Path filePath = Paths.get(uploadPath).resolve(key);
            Files.deleteIfExists(filePath);

            log.info("文件删除成功 (本地): path={}", filePath);
        } catch (IOException e) {
            log.warn("文件删除失败 (本地): key={}, error={}", key, e.getMessage());
        }
    }

    @Override
    public String getUrl(String key) {
        String url = baseUrl;
        if (!url.endsWith("/")) {
            url = url + "/";
        }
        return url + key;
    }

    @Override
    public String getPresignedUrl(String key, Duration duration) {
        // 本地存储不支持预签名 URL，直接返回普通 URL
        return getUrl(key);
    }
}
