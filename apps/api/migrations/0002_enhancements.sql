-- ============================================================
-- LoveLounge Cloudflare D1 Schema Enhancements
-- Migration: 0002_enhancements.sql
-- Adds public guest submission metadata, moderation configs, and composite indexes
-- ============================================================

ALTER TABLE love_card ADD COLUMN guest_name TEXT NOT NULL DEFAULT '';
ALTER TABLE love_card ADD COLUMN source TEXT NOT NULL DEFAULT 'admin';

CREATE INDEX IF NOT EXISTS idx_love_card_status_likes ON love_card (status, like_count DESC, create_time DESC);
CREATE INDEX IF NOT EXISTS idx_love_card_source ON love_card (source, status);
CREATE INDEX IF NOT EXISTS idx_cocktail_status_likes ON cocktail_creation (status, like_count DESC, create_time DESC);

INSERT OR IGNORE INTO sys_config (config_key, config_value, description) VALUES
('allow_public_card_submit', '1', '是否允许公开门户游客投递恋爱卡片（1允许 0关闭）'),
('public_card_auto_approve', '1', '公开投递恋爱卡片是否自动通过展示（1自动公开 0需管理员审核）');
