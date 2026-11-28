-- ============================================================
-- LoveLounge Cloudflare D1 Seed Data
-- Default Admin: admin / admin123
-- ============================================================

-- 1. Default Admin User (PBKDF2-SHA256 100k iterations for "admin123")
INSERT OR IGNORE INTO sys_user (id, username, password, nickname, avatar, email, phone, bio, status, deleted) VALUES
(1, 'admin', 'pbkdf2_sha256$100000$4c6f76654c6f756e6765536565643031$2f76107d861f3b9491fe6f0e6625f68839c1f9e28471324b2cd15df877f02540', '超级管理员', '', 'admin@lovelounge.app', '', 'LoveLounge 恋与酒歌管理员', 1, 0);

-- 2. Roles
INSERT OR IGNORE INTO sys_role (id, name, code, description, sort, status, deleted) VALUES
(1, '超级管理员', 'admin', '拥有系统所有权限', 1, 1, 0),
(2, '普通用户', 'user', '可管理自己的恋爱卡片、鸡尾酒与文件', 2, 1, 0);

INSERT OR IGNORE INTO sys_user_role (user_id, role_id) VALUES (1, 1);

-- 3. Menus & Permissions
INSERT OR IGNORE INTO sys_menu (id, parent_id, name, path, component, icon, type, permission, sort, visible) VALUES
-- Dashboard (3D Love Galaxy)
(1, 0, '恋与酒歌', '/dashboard', 'dashboard/LoveGalaxy', 'GlobalOutlined', 1, NULL, 1, 1),

-- Love Card
(2, 0, '恋爱卡片', '/love-card', 'love-card/index', 'HeartOutlined', 1, 'love:card:list', 2, 1),
(21, 2, '查看卡片', NULL, NULL, NULL, 2, 'love:card:query', 1, 1),
(22, 2, '新增卡片', NULL, NULL, NULL, 2, 'love:card:add', 2, 1),
(23, 2, '编辑卡片', NULL, NULL, NULL, 2, 'love:card:edit', 3, 1),
(24, 2, '删除卡片', NULL, NULL, NULL, 2, 'love:card:delete', 4, 1),

-- Cocktail Bar
(3, 0, '酒馆管理', '/cocktail', 'cocktail/index', 'CoffeeOutlined', 1, 'cocktail:creation:list', 3, 1),
(31, 3, '查看酒馆', NULL, NULL, NULL, 2, 'cocktail:creation:query', 1, 1),
(32, 3, '新增创作', NULL, NULL, NULL, 2, 'cocktail:creation:add', 2, 1),
(33, 3, '编辑创作', NULL, NULL, NULL, 2, 'cocktail:creation:edit', 3, 1),
(34, 3, '删除创作', NULL, NULL, NULL, 2, 'cocktail:creation:delete', 4, 1),

-- User Management
(10, 0, '用户管理', '/user', NULL, 'UserOutlined', 0, NULL, 10, 1),
(11, 10, '用户列表', '/user/list', 'user/user/index', 'TeamOutlined', 1, 'system:user:list', 1, 1),
(12, 10, '角色管理', '/user/role', 'user/role/index', 'SafetyCertificateOutlined', 1, 'system:role:list', 2, 1),
(13, 10, '菜单管理', '/user/menu', 'user/menu/index', 'MenuOutlined', 1, 'system:menu:list', 3, 1),
(111, 11, '查询用户', NULL, NULL, NULL, 2, 'system:user:query', 1, 1),
(112, 11, '新增用户', NULL, NULL, NULL, 2, 'system:user:add', 2, 1),
(113, 11, '编辑用户', NULL, NULL, NULL, 2, 'system:user:edit', 3, 1),
(114, 11, '删除用户', NULL, NULL, NULL, 2, 'system:user:delete', 4, 1),
(115, 11, '重置密码', NULL, NULL, NULL, 2, 'system:user:resetPwd', 5, 1),
(121, 12, '管理角色', NULL, NULL, NULL, 2, 'system:role:edit', 1, 1),
(131, 13, '管理菜单', NULL, NULL, NULL, 2, 'system:menu:edit', 1, 1),

-- System Settings
(30, 0, '系统设置', '/system', NULL, 'SettingOutlined', 0, NULL, 30, 1),
(35, 30, '系统配置', '/system/config', 'system/config/index', 'ToolOutlined', 1, 'system:config:query', 1, 1),
(36, 30, 'AI API配置', '/system/ai-config', 'system/ai-config/index', 'RobotOutlined', 1, 'system:config:query', 2, 1),
(37, 30, '文件管理', '/system/file', 'content/file/index', 'FileImageOutlined', 1, 'content:file:list', 3, 1),
(38, 30, '数据字典', '/system/dict', 'system/dict/index', 'BookOutlined', 1, 'system:dict:list', 4, 1),
(39, 30, '操作日志', '/system/log', 'system/log/index', 'FileSearchOutlined', 1, 'system:log:list', 5, 1),
(351, 35, '修改配置', NULL, NULL, NULL, 2, 'system:config:edit', 1, 1),
(371, 37, '上传文件', NULL, NULL, NULL, 2, 'content:file:add', 1, 1),
(372, 37, '删除文件', NULL, NULL, NULL, 2, 'content:file:delete', 2, 1),
(381, 38, '管理字典', NULL, NULL, NULL, 2, 'system:dict:edit', 1, 1);

-- Assign all menus to admin role
INSERT OR IGNORE INTO sys_role_menu (role_id, menu_id)
SELECT 1, id FROM sys_menu;

-- Assign love card, cocktail & file permissions to regular user role
INSERT OR IGNORE INTO sys_role_menu (role_id, menu_id) VALUES
(2, 1), (2, 2), (2, 21), (2, 22), (2, 23), (2, 24),
(2, 3), (2, 31), (2, 32), (2, 33), (2, 34),
(2, 37), (2, 371), (2, 372);

-- 4. Cocktail Bases
INSERT OR IGNORE INTO cocktail_base (id, name, name_en, type, description, color, alcohol_content, sort, status) VALUES
(1, '金酒', 'Gin', 'gin', '杜松子酒，经典鸡尾酒基酒', '#E8F4F8', 40.0, 1, 1),
(2, '伏特加', 'Vodka', 'vodka', '无色无味的烈酒，可塑性强', '#FFFFFF', 40.0, 2, 1),
(3, '朗姆酒', 'Rum', 'rum', '甘蔗蒸馏酒，热带风情', '#FFE4B5', 40.0, 3, 1),
(4, '威士忌', 'Whiskey', 'whiskey', '谷物蒸馏陈酿烈酒', '#D4A574', 43.0, 4, 1),
(5, '龙舌兰', 'Tequila', 'tequila', '墨西哥特产烈酒', '#F5F5DC', 38.0, 5, 1),
(6, '白兰地', 'Brandy', 'brandy', '葡萄蒸馏陈酿烈酒', '#CD853F', 40.0, 6, 1);

-- 5. Cocktail Ingredients
INSERT OR IGNORE INTO cocktail_ingredient (id, name, name_en, type, description, color, sort, status) VALUES
(1, '青柠汁', 'Lime Juice', 'juice', '新鲜青柠榨汁', '#90EE90', 1, 1),
(2, '柠檬汁', 'Lemon Juice', 'juice', '新鲜柠檬榨汁', '#FFFACD', 2, 1),
(3, '橙汁', 'Orange Juice', 'juice', '新鲜橙子榨汁', '#FFA500', 3, 1),
(4, '蔓越莓汁', 'Cranberry Juice', 'juice', '酸甜蔓越莓果汁', '#DC143C', 4, 1),
(5, '菠萝汁', 'Pineapple Juice', 'juice', '热带菠萝果汁', '#FFE135', 5, 1),
(6, '糖浆', 'Simple Syrup', 'syrup', '基础糖浆', '#FFFFFF', 10, 1),
(7, '石榴糖浆', 'Grenadine', 'syrup', '红石榴风味糖浆', '#FF4500', 11, 1),
(8, '蓝柑糖浆', 'Blue Curacao', 'syrup', '蓝色柑橘利口酒', '#1E90FF', 12, 1),
(9, '苏打水', 'Soda Water', 'soda', '碳酸苏打水', '#F0F8FF', 20, 1),
(10, '汤力水', 'Tonic Water', 'soda', '奎宁风味碳酸水', '#F5FFFA', 21, 1),
(11, '姜汁汽水', 'Ginger Ale', 'soda', '姜味碳酸饮料', '#F5DEB3', 22, 1),
(12, '薄荷叶', 'Mint Leaves', 'herb', '新鲜薄荷叶', '#98FB98', 30, 1),
(13, '青柠片', 'Lime Wedge', 'fruit', '青柠切片装饰', '#32CD32', 31, 1),
(14, '樱桃', 'Cherry', 'fruit', '鸡尾酒樱桃', '#FF0000', 32, 1),
(15, '橙皮', 'Orange Peel', 'fruit', '橙皮装饰', '#FF8C00', 33, 1);

-- 6. Sample Love Cards
INSERT OR IGNORE INTO love_card (id, user_id, recipient_name, content, card_style, background_color, font_style, is_anonymous, like_count, view_count, status) VALUES
(1, 1, '亲爱的', '遇见你是我最美丽的意外，愿时光温柔以待，愿我们永远相爱。', 'romantic', '#FF6B9D', 'default', 0, 128, 520, 1),
(2, 1, '宝贝', '你是我心中最亮的星，照亮我前行的路。', 'elegant', '#C084FC', 'default', 0, 89, 320, 1),
(3, 1, '', '愿你的每一天都充满阳光和微笑。', 'cute', '#FFB6C1', 'default', 1, 56, 180, 1);

-- 7. Sample Cocktail Creations
INSERT OR IGNORE INTO cocktail_creation (id, user_id, name, description, base_id, ingredients, image_url, image_prompt, like_count, view_count, status) VALUES
(1, 1, '初恋的味道', '甜蜜中带着一丝青涩，像极了初恋的感觉。', 1, '[{"id":1,"amount":30,"unit":"ml"},{"id":6,"amount":15,"unit":"ml"},{"id":12,"amount":2,"unit":"片"}]', '', '', 88, 256, 1),
(2, 1, '星空之吻', '深邃的蓝色像夜空，倒映着我们的爱情故事。', 2, '[{"id":8,"amount":20,"unit":"ml"},{"id":9,"amount":60,"unit":"ml"},{"id":13,"amount":1,"unit":"片"}]', '', '', 66, 189, 1);

-- 8. Default AI Config Placeholders
INSERT OR IGNORE INTO ai_config (config_type, config_mode, base_url, api_key, model, enabled, remark) VALUES
('text', 'api_key', 'https://generativelanguage.googleapis.com/v1beta', '', 'gemini-2.5-flash', 1, '文本生成 API'),
('image', 'api_key', '', '', '', 1, '图片生成 API');

-- 9. System Configs
INSERT OR IGNORE INTO sys_config (config_key, config_value, description) VALUES
('site_name', 'LoveLounge', '站点名称'),
('site_logo', '/logo.svg', '站点 Logo'),
('site_description', '恋与酒歌 - 运行于 Cloudflare 边缘网络的浪漫空间', '站点描述'),
('upload_max_size', '50', '上传文件最大大小(MB)');

-- 10. System Dictionaries
INSERT OR IGNORE INTO sys_dict_type (id, name, code, description, status) VALUES
(1, '用户状态', 'user_status', '用户账号启停状态', 1),
(2, '卡片风格', 'love_card_style', '恋爱卡片视觉样式', 1),
(3, '通用状态', 'common_status', '通用开关状态', 1);

INSERT OR IGNORE INTO sys_dict_data (id, dict_type_id, label, value, sort, status) VALUES
(1, 1, '启用', '1', 1, 1),
(2, 1, '禁用', '0', 2, 1),
(3, 2, '浪漫', 'romantic', 1, 1),
(4, 2, '可爱', 'cute', 2, 1),
(5, 2, '优雅', 'elegant', 3, 1),
(6, 2, '简约', 'simple', 4, 1),
(7, 3, '是', '1', 1, 1),
(8, 3, '否', '0', 2, 1);
