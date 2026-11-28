-- ============================================================
-- LoveLounge Cloudflare D1 (SQLite) Initial Schema Migration
-- Migration: 0001_init.sql
-- ============================================================

PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------
-- 1. RBAC: Users, Roles, Menus
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS sys_user (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  nickname TEXT DEFAULT '',
  avatar TEXT DEFAULT '',
  email TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  remark TEXT DEFAULT '',
  status INTEGER NOT NULL DEFAULT 1,
  deleted INTEGER NOT NULL DEFAULT 0,
  create_time TEXT NOT NULL DEFAULT (datetime('now')),
  update_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sys_role (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  status INTEGER NOT NULL DEFAULT 1,
  deleted INTEGER NOT NULL DEFAULT 0,
  create_time TEXT NOT NULL DEFAULT (datetime('now')),
  update_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sys_menu (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  path TEXT DEFAULT NULL,
  component TEXT DEFAULT NULL,
  icon TEXT DEFAULT NULL,
  type INTEGER NOT NULL DEFAULT 0, -- 0: directory, 1: menu, 2: button
  permission TEXT DEFAULT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  visible INTEGER NOT NULL DEFAULT 1,
  create_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sys_user_role (
  user_id INTEGER NOT NULL,
  role_id INTEGER NOT NULL,
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS sys_role_menu (
  role_id INTEGER NOT NULL,
  menu_id INTEGER NOT NULL,
  PRIMARY KEY (role_id, menu_id)
);

-- ------------------------------------------------------------
-- 2. Love Card Module
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS love_card (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  recipient_name TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  card_style TEXT NOT NULL DEFAULT 'romantic',
  background_color TEXT NOT NULL DEFAULT '#FF6B9D',
  font_style TEXT NOT NULL DEFAULT 'default',
  is_anonymous INTEGER NOT NULL DEFAULT 0,
  like_count INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  status INTEGER NOT NULL DEFAULT 1,
  create_time TEXT NOT NULL DEFAULT (datetime('now')),
  update_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_love_card_user_id ON love_card (user_id);
CREATE INDEX IF NOT EXISTS idx_love_card_status ON love_card (status);
CREATE INDEX IF NOT EXISTS idx_love_card_create_time ON love_card (create_time DESC);

-- ------------------------------------------------------------
-- 3. Cocktail / Bar Module
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS cocktail_base (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL,
  description TEXT DEFAULT '',
  icon TEXT DEFAULT '',
  color TEXT DEFAULT '#FFFFFF',
  alcohol_content REAL NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0,
  status INTEGER NOT NULL DEFAULT 1,
  create_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cocktail_ingredient (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL,
  description TEXT DEFAULT '',
  color TEXT DEFAULT '#FFFFFF',
  icon TEXT DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  status INTEGER NOT NULL DEFAULT 1,
  create_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cocktail_creation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  base_id INTEGER DEFAULT NULL,
  ingredients TEXT DEFAULT '[]', -- JSON array: [{id, amount, unit}]
  image_url TEXT DEFAULT '',
  image_prompt TEXT DEFAULT '',
  love_card_id INTEGER DEFAULT NULL,
  like_count INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  status INTEGER NOT NULL DEFAULT 1,
  create_time TEXT NOT NULL DEFAULT (datetime('now')),
  update_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_cocktail_user_id ON cocktail_creation (user_id);
CREATE INDEX IF NOT EXISTS idx_cocktail_base_id ON cocktail_creation (base_id);
CREATE INDEX IF NOT EXISTS idx_cocktail_status ON cocktail_creation (status);
CREATE INDEX IF NOT EXISTS idx_cocktail_create_time ON cocktail_creation (create_time DESC);

-- ------------------------------------------------------------
-- 4. Cloudflare R2 File Metadata
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS cms_file (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  original_name TEXT DEFAULT '',
  path TEXT NOT NULL, -- R2 object key
  url TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL DEFAULT 'application/octet-stream',
  storage_type TEXT NOT NULL DEFAULT 'r2',
  user_id INTEGER DEFAULT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  create_time TEXT NOT NULL DEFAULT (datetime('now')),
  update_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_cms_file_deleted ON cms_file (deleted);
CREATE INDEX IF NOT EXISTS idx_cms_file_type ON cms_file (type);
CREATE INDEX IF NOT EXISTS idx_cms_file_create_time ON cms_file (create_time DESC);

-- ------------------------------------------------------------
-- 5. AI Configuration, Generation Logs & Gemini OAuth
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ai_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_type TEXT NOT NULL UNIQUE, -- 'text' | 'image'
  config_mode TEXT NOT NULL DEFAULT 'api_key', -- 'api_key' | 'oauth'
  base_url TEXT NOT NULL DEFAULT '',
  api_key TEXT NOT NULL DEFAULT '', -- AES-GCM encrypted
  model TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  remark TEXT DEFAULT '',
  create_time TEXT NOT NULL DEFAULT (datetime('now')),
  update_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_generation_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cocktail_id INTEGER DEFAULT NULL,
  cocktail_name TEXT DEFAULT '',
  input_description TEXT DEFAULT '',
  generated_prompt TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  text_model TEXT DEFAULT '',
  image_model TEXT DEFAULT '',
  text_tokens INTEGER DEFAULT NULL,
  generation_time_ms INTEGER DEFAULT 0,
  status INTEGER NOT NULL DEFAULT 1,
  error_message TEXT DEFAULT '',
  user_id INTEGER DEFAULT NULL,
  create_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_ai_log_user ON ai_generation_log (user_id);
CREATE INDEX IF NOT EXISTS idx_ai_log_time ON ai_generation_log (create_time DESC);

CREATE TABLE IF NOT EXISTS gemini_oauth_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  access_token TEXT NOT NULL DEFAULT '', -- AES-GCM encrypted
  refresh_token TEXT NOT NULL DEFAULT '', -- AES-GCM encrypted
  expires_at TEXT DEFAULT NULL,
  email TEXT DEFAULT '',
  name TEXT DEFAULT '',
  picture TEXT DEFAULT '',
  text_model TEXT DEFAULT '',
  image_model TEXT DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1,
  create_time TEXT NOT NULL DEFAULT (datetime('now')),
  update_time TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------
-- 6. System Settings: Config, Dictionary, Audit Logs
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS sys_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_key TEXT NOT NULL UNIQUE,
  config_value TEXT DEFAULT '',
  description TEXT DEFAULT '',
  create_time TEXT NOT NULL DEFAULT (datetime('now')),
  update_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sys_dict_type (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  status INTEGER NOT NULL DEFAULT 1,
  create_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sys_dict_data (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dict_type_id INTEGER NOT NULL,
  label TEXT NOT NULL,
  value TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  status INTEGER NOT NULL DEFAULT 1,
  create_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_dict_data_type ON sys_dict_data (dict_type_id);

CREATE TABLE IF NOT EXISTS sys_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER DEFAULT NULL,
  username TEXT DEFAULT '',
  operation TEXT DEFAULT '',
  method TEXT DEFAULT '',
  params TEXT DEFAULT '',
  ip TEXT DEFAULT '',
  duration INTEGER NOT NULL DEFAULT 0,
  status INTEGER NOT NULL DEFAULT 1,
  error_msg TEXT DEFAULT '',
  create_time TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sys_log_user ON sys_log (user_id);
CREATE INDEX IF NOT EXISTS idx_sys_log_time ON sys_log (create_time DESC);
