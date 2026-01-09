-- =====================================================
-- LoveLonge Management System Initial Data
-- =====================================================

-- 初始化管理员用户 (密码: admin123)
INSERT INTO `sys_user` (`username`, `password`, `nickname`, `status`) VALUES
('admin', '$2a$10$EqKcp1WFKVQISheBxkVJceXl.9ssKxpHJXhq8Mgjw2.LMFtmnJNKK', '超级管理员', 1);

-- 初始化角色
INSERT INTO `sys_role` (`name`, `code`, `description`, `status`) VALUES
('超级管理员', 'admin', '拥有所有权限', 1),
('普通用户', 'user', '普通用户角色', 1);

-- 初始化用户角色关联
INSERT INTO `sys_user_role` (`user_id`, `role_id`) VALUES
(1, 1);

-- 初始化菜单
INSERT INTO `sys_menu` (`id`, `parent_id`, `name`, `path`, `component`, `icon`, `type`, `permission`, `sort`, `visible`) VALUES
-- 仪表盘
(1, 0, '仪表盘', '/dashboard', 'dashboard/index', 'DashboardOutlined', 1, NULL, 1, 1),

-- 用户管理
(10, 0, '用户管理', '/user', NULL, 'UserOutlined', 0, NULL, 10, 1),
(11, 10, '用户列表', '/user/list', 'user/user/index', 'TeamOutlined', 1, 'system:user:list', 1, 1),
(12, 10, '角色管理', '/user/role', 'user/role/index', 'SafetyCertificateOutlined', 1, 'system:role:list', 2, 1),
(13, 10, '菜单管理', '/user/menu', 'user/menu/index', 'MenuOutlined', 1, 'system:menu:list', 3, 1),

-- 用户管理按钮权限
(111, 11, '查询', NULL, NULL, NULL, 2, 'system:user:query', 1, 1),
(112, 11, '新增', NULL, NULL, NULL, 2, 'system:user:add', 2, 1),
(113, 11, '编辑', NULL, NULL, NULL, 2, 'system:user:edit', 3, 1),
(114, 11, '删除', NULL, NULL, NULL, 2, 'system:user:delete', 4, 1),
(115, 11, '重置密码', NULL, NULL, NULL, 2, 'system:user:resetPwd', 5, 1),

-- 内容管理
(20, 0, '内容管理', '/content', NULL, 'FileTextOutlined', 0, NULL, 20, 1),
(21, 20, '文章管理', '/content/article', 'content/article/index', 'ReadOutlined', 1, 'content:article:list', 1, 1),
(22, 20, '分类管理', '/content/category', 'content/category/index', 'AppstoreOutlined', 1, 'content:category:list', 2, 1),
(23, 20, '标签管理', '/content/tag', 'content/tag/index', 'TagsOutlined', 1, 'content:tag:list', 3, 1),
(24, 20, '文件管理', '/content/file', 'content/file/index', 'FolderOutlined', 1, 'content:file:list', 4, 1),

-- 文章管理按钮权限
(211, 21, '查询', NULL, NULL, NULL, 2, 'content:article:query', 1, 1),
(212, 21, '新增', NULL, NULL, NULL, 2, 'content:article:add', 2, 1),
(213, 21, '编辑', NULL, NULL, NULL, 2, 'content:article:edit', 3, 1),
(214, 21, '删除', NULL, NULL, NULL, 2, 'content:article:delete', 4, 1),

-- 系统设置
(30, 0, '系统设置', '/system', NULL, 'SettingOutlined', 0, NULL, 30, 1),
(31, 30, '系统配置', '/system/config', 'system/config/index', 'ToolOutlined', 1, 'system:config:list', 1, 1),
(32, 30, '数据字典', '/system/dict', 'system/dict/index', 'BookOutlined', 1, 'system:dict:list', 2, 1),
(33, 30, '操作日志', '/system/log', 'system/log/index', 'FileSearchOutlined', 1, 'system:log:list', 3, 1);

-- 超级管理员分配所有菜单
INSERT INTO `sys_role_menu` (`role_id`, `menu_id`)
SELECT 1, `id` FROM `sys_menu`;

-- 初始化系统配置
INSERT INTO `sys_config` (`config_key`, `config_value`, `description`) VALUES
('site_name', 'LoveLonge', '站点名称'),
('site_logo', '/logo.png', '站点Logo'),
('site_description', 'LoveLonge Management System', '站点描述'),
('upload_max_size', '50', '上传文件最大大小(MB)');

-- 初始化字典类型
INSERT INTO `sys_dict_type` (`name`, `code`, `description`, `status`) VALUES
('用户状态', 'user_status', '用户状态字典', 1),
('文章状态', 'article_status', '文章状态字典', 1),
('通用状态', 'common_status', '通用状态字典', 1);

-- 初始化字典数据
INSERT INTO `sys_dict_data` (`dict_type_id`, `label`, `value`, `sort`, `status`) VALUES
(1, '启用', '1', 1, 1),
(1, '禁用', '0', 2, 1),
(2, '草稿', '0', 1, 1),
(2, '已发布', '1', 2, 1),
(3, '是', '1', 1, 1),
(3, '否', '0', 2, 1);
