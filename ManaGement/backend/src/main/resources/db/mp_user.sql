-- =====================================================
-- LoveLounge 用户表迁移脚本
-- 从微信登录迁移到传统登录模式
-- =====================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 备份原表（可选）
-- CREATE TABLE mp_user_backup AS SELECT * FROM mp_user;

-- 删除原表并重建
DROP TABLE IF EXISTS `mp_user`;
CREATE TABLE `mp_user` (
    `id` BIGINT NOT NULL AUTO_INCREMENT COMMENT '主键ID（内部使用）',
    `unique_id` VARCHAR(30) NOT NULL COMMENT '区块链风格唯一ID（对外展示）',
    `username` VARCHAR(50) NOT NULL COMMENT '用户名',
    `password` VARCHAR(100) NOT NULL COMMENT '密码(BCrypt加密)',
    `email` VARCHAR(100) DEFAULT NULL COMMENT '邮箱(可选)',
    `nickname` VARCHAR(50) DEFAULT NULL COMMENT '昵称',
    `avatar` VARCHAR(255) DEFAULT NULL COMMENT '头像',
    `gender` TINYINT DEFAULT 0 COMMENT '性别 0-未知 1-男 2-女',
    `status` TINYINT DEFAULT 1 COMMENT '状态 0-禁用 1-启用',
    `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_unique_id` (`unique_id`),
    UNIQUE KEY `uk_username` (`username`),
    UNIQUE KEY `uk_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='小程序用户表';

SET FOREIGN_KEY_CHECKS = 1;

-- 说明:
-- 1. unique_id: 区块链风格唯一ID，格式为 LV-{时间戳hex}-{随机12位}
-- 2. username: 用户名，用于登录，4-20个字符
-- 3. password: BCrypt 加密存储
-- 4. email: 邮箱，可选字段
-- 5. 移除了原来的 open_id, union_id, phone 字段
