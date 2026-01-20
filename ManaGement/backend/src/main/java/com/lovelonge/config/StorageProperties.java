package com.lovelonge.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * 存储配置属性
 */
@Data
@Component
@ConfigurationProperties(prefix = "storage")
public class StorageProperties {

    /**
     * 存储类型: local, bitiful
     */
    private String type = "local";

    /**
     * Bitiful S4 配置
     */
    private Bitiful bitiful = new Bitiful();

    @Data
    public static class Bitiful {
        /**
         * S3 Endpoint
         */
        private String endpoint = "https://s3.bitiful.net/";

        /**
         * 区域
         */
        private String region = "cn-north-1";

        /**
         * Access Key
         */
        private String accessKey;

        /**
         * Secret Key
         */
        private String secretKey;

        /**
         * Bucket 名称
         */
        private String bucketName;

        /**
         * CDN/自定义域名 (用于生成访问 URL)
         */
        private String baseUrl;
    }
}
