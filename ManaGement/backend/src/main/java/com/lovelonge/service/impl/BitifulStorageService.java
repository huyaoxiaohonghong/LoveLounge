package com.lovelonge.service.impl;

import com.lovelonge.config.StorageProperties;
import com.lovelonge.exception.BusinessException;
import com.lovelonge.service.StorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.*;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;

import java.io.InputStream;
import java.time.Duration;

/**
 * Bitiful S4 对象存储服务实现
 */
@Slf4j
@Service
@RequiredArgsConstructor
@ConditionalOnProperty(name = "storage.type", havingValue = "bitiful")
public class BitifulStorageService implements StorageService {

    private final S3Client s3Client;
    private final S3Presigner s3Presigner;
    private final StorageProperties storageProperties;

    @Override
    public String upload(InputStream inputStream, String key, String contentType, long size) {
        String bucketName = storageProperties.getBitiful().getBucketName();

        try {
            PutObjectRequest request = PutObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    .contentType(contentType)
                    .contentLength(size)
                    .build();

            s3Client.putObject(request, RequestBody.fromInputStream(inputStream, size));

            log.info("文件上传成功: bucket={}, key={}", bucketName, key);

            return getUrl(key);
        } catch (S3Exception e) {
            log.error("文件上传失败: bucket={}, key={}, error={}", bucketName, key, e.getMessage());
            throw new BusinessException("文件上传失败: " + e.getMessage());
        }
    }

    @Override
    public void delete(String key) {
        String bucketName = storageProperties.getBitiful().getBucketName();

        try {
            DeleteObjectRequest request = DeleteObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    .build();

            s3Client.deleteObject(request);

            log.info("文件删除成功: bucket={}, key={}", bucketName, key);
        } catch (S3Exception e) {
            log.error("文件删除失败: bucket={}, key={}, error={}", bucketName, key, e.getMessage());
            throw new BusinessException("文件删除失败: " + e.getMessage());
        }
    }

    @Override
    public String getUrl(String key) {
        String baseUrl = storageProperties.getBitiful().getBaseUrl();
        // 确保 baseUrl 以 / 结尾
        if (!baseUrl.endsWith("/")) {
            baseUrl = baseUrl + "/";
        }
        return baseUrl + key;
    }

    @Override
    public String getPresignedUrl(String key, Duration duration) {
        String bucketName = storageProperties.getBitiful().getBucketName();

        try {
            GetObjectRequest getObjectRequest = GetObjectRequest.builder()
                    .bucket(bucketName)
                    .key(key)
                    .build();

            GetObjectPresignRequest presignRequest = GetObjectPresignRequest.builder()
                    .signatureDuration(duration)
                    .getObjectRequest(getObjectRequest)
                    .build();

            PresignedGetObjectRequest presignedRequest = s3Presigner.presignGetObject(presignRequest);

            return presignedRequest.url().toString();
        } catch (S3Exception e) {
            log.error("生成预签名 URL 失败: bucket={}, key={}, error={}", bucketName, key, e.getMessage());
            throw new BusinessException("生成预签名 URL 失败: " + e.getMessage());
        }
    }
}
