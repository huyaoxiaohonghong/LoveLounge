-- Wave 2 performance indexes for high-frequency queries and joins

CREATE INDEX IF NOT EXISTS idx_sys_user_role_role_id ON sys_user_role(role_id);
CREATE INDEX IF NOT EXISTS idx_sys_role_menu_menu_id ON sys_role_menu(menu_id);
CREATE INDEX IF NOT EXISTS idx_sys_menu_parent_id ON sys_menu(parent_id);

CREATE INDEX IF NOT EXISTS idx_cms_file_user_deleted ON cms_file(user_id, deleted);
CREATE INDEX IF NOT EXISTS idx_cms_file_deleted_time ON cms_file(deleted, create_time DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_cms_file_path ON cms_file(path);

CREATE INDEX IF NOT EXISTS idx_sys_log_username_time ON sys_log(username, create_time DESC);
CREATE INDEX IF NOT EXISTS idx_sys_log_user_time ON sys_log(user_id, create_time DESC);

CREATE INDEX IF NOT EXISTS idx_love_card_user_time ON love_card(user_id, create_time DESC);
CREATE INDEX IF NOT EXISTS idx_cocktail_user_time ON cocktail_creation(user_id, create_time DESC);
