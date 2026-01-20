-- =====================================================
-- Bitiful S4 对象存储迁移脚本
-- 为 cms_file 表添加 storage_type 字段
-- =====================================================

-- 添加存储类型字段
ALTER TABLE `cms_file` ADD COLUMN `storage_type` VARCHAR(20) DEFAULT 'local' COMMENT '存储类型: local, bitiful' AFTER `type`;

-- 对于已存在的记录，保持为 local
UPDATE `cms_file` SET `storage_type` = 'local' WHERE `storage_type` IS NULL;
