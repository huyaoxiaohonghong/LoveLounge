package com.lovelonge.service;

import java.io.InputStream;
import java.time.Duration;

/**
 * 存储服务接口
 * 抽象文件存储操作，支持多种存储后端
 */
public interface StorageService {

    /**
     * 上传文件
     *
     * @param inputStream 文件输入流
     * @param key         对象 Key（存储路径）
     * @param contentType 文件 MIME 类型
     * @param size        文件大小
     * @return 文件访问 URL
     */
    String upload(InputStream inputStream, String key, String contentType, long size);

    /**
     * 删除文件
     *
     * @param key 对象 Key
     */
    void delete(String key);

    /**
     * 获取文件访问 URL
     *
     * @param key 对象 Key
     * @return 访问 URL
     */
    String getUrl(String key);

    /**
     * 获取预签名 URL（用于私有文件临时访问）
     *
     * @param key      对象 Key
     * @param duration 有效时长
     * @return 预签名 URL
     */
    String getPresignedUrl(String key, Duration duration);
}
