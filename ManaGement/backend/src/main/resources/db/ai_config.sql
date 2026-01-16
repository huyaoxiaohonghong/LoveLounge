-- AI 配置和生成记录表
-- 执行此 SQL 到 LoveLounge 数据库

-- 1. AI API 配置表
CREATE TABLE IF NOT EXISTS `ai_config` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `config_type` VARCHAR(20) NOT NULL COMMENT '配置类型: text, image',
    `base_url` VARCHAR(500) NOT NULL COMMENT 'API 基础地址',
    `api_key` VARCHAR(500) COMMENT 'API Key（加密存储）',
    `model` VARCHAR(100) COMMENT '选择的模型',
    `enabled` TINYINT(1) DEFAULT 1 COMMENT '是否启用',
    `remark` VARCHAR(200) COMMENT '备注',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_config_type` (`config_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI API 配置表';

-- 2. AI 生成记录表（存储提示词和生成的图片）
CREATE TABLE IF NOT EXISTS `ai_generation_log` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID',
    `cocktail_id` BIGINT COMMENT '关联的鸡尾酒ID',
    `cocktail_name` VARCHAR(100) COMMENT '鸡尾酒名称',
    `input_description` TEXT COMMENT '输入的鸡尾酒描述',
    `generated_prompt` TEXT COMMENT 'AI 生成的图片提示词',
    `image_url` VARCHAR(1000) COMMENT '生成的图片 URL',
    `text_model` VARCHAR(100) COMMENT '使用的文本模型',
    `image_model` VARCHAR(100) COMMENT '使用的图片模型',
    `text_tokens` INT COMMENT '文本 API 消耗的 token',
    `generation_time_ms` INT COMMENT '生成耗时（毫秒）',
    `status` TINYINT DEFAULT 1 COMMENT '状态: 0失败, 1成功',
    `error_message` VARCHAR(500) COMMENT '错误信息',
    `user_id` BIGINT COMMENT '操作用户ID',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (`id`),
    KEY `idx_cocktail_id` (`cocktail_id`),
    KEY `idx_user_id` (`user_id`),
    KEY `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='AI 生成记录表';

-- 插入默认配置（可选）
INSERT IGNORE INTO `ai_config` (`config_type`, `base_url`, `model`, `remark`) VALUES
('text', 'https://generativelanguage.googleapis.com/v1beta', 'gemini-1.5-flash', '文本生成 API'),
('image', '', '', '图片生成 API');
