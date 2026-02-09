-- =====================================================
-- Gemini OAuth2 认证模块
-- 添加OAuth配置表和扩展AI配置表
-- =====================================================

-- 创建Gemini OAuth配置表
CREATE TABLE `gemini_oauth_config` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `user_id` BIGINT NOT NULL COMMENT '用户ID',
    `access_token` TEXT COMMENT '访问令牌（加密存储）',
    `refresh_token` TEXT COMMENT '刷新令牌（加密存储）',
    `expires_at` DATETIME COMMENT 'Token过期时间',
    `email` VARCHAR(100) COMMENT 'Google邮箱',
   `name` VARCHAR(100) COMMENT 'Google用户名',
    `picture` VARCHAR(255) COMMENT 'Google头像',
    `text_model` VARCHAR(100) COMMENT '文本生成模型',
    `image_model` VARCHAR(100) COMMENT '图片生成模型',
    `enabled` TINYINT DEFAULT 1 COMMENT '是否启用 0-禁用 1-启用',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (`id`),
    KEY `idx_user` (`user_id`),
    KEY `idx_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Gemini OAuth配置表';

-- 扩展AI配置表，添加配置模式字段
ALTER TABLE `ai_config` 
ADD COLUMN `config_mode` VARCHAR(20) DEFAULT 'api_key' COMMENT '配置模式: api_key, oauth' AFTER `config_type`;
