-- =====================================================
-- LoveLonge 恋爱卡片 & 酒馆模块 数据库设计
-- =====================================================

-- 恋爱卡片表
CREATE TABLE IF NOT EXISTS `love_card` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL COMMENT '发送者ID',
  `recipient_name` VARCHAR(50) DEFAULT '' COMMENT '接收者名称',
  `content` TEXT NOT NULL COMMENT '留言内容',
  `card_style` VARCHAR(20) DEFAULT 'romantic' COMMENT '卡片样式:romantic/cute/elegant/simple',
  `background_color` VARCHAR(20) DEFAULT '#FF6B9D' COMMENT '背景色',
  `font_style` VARCHAR(20) DEFAULT 'default' COMMENT '字体风格',
  `is_anonymous` TINYINT(1) DEFAULT 0 COMMENT '是否匿名:0否 1是',
  `like_count` INT DEFAULT 0 COMMENT '点赞数',
  `view_count` INT DEFAULT 0 COMMENT '浏览数',
  `status` TINYINT DEFAULT 1 COMMENT '状态:0隐藏 1显示',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_status` (`status`),
  INDEX `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='恋爱卡片表';

-- 基酒表
CREATE TABLE IF NOT EXISTS `cocktail_base` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL COMMENT '基酒名称',
  `name_en` VARCHAR(50) DEFAULT '' COMMENT '英文名',
  `type` VARCHAR(20) NOT NULL COMMENT '类型:gin/vodka/rum/whiskey/tequila/brandy',
  `description` TEXT COMMENT '描述',
  `icon` VARCHAR(255) DEFAULT '' COMMENT '图标URL',
  `color` VARCHAR(20) DEFAULT '#FFFFFF' COMMENT '颜色代码',
  `alcohol_content` DECIMAL(5,2) DEFAULT 0 COMMENT '酒精度',
  `sort` INT DEFAULT 0 COMMENT '排序',
  `status` TINYINT DEFAULT 1 COMMENT '状态:0禁用 1启用',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='基酒表';

-- 配料表
CREATE TABLE IF NOT EXISTS `cocktail_ingredient` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL COMMENT '配料名称',
  `name_en` VARCHAR(50) DEFAULT '' COMMENT '英文名',
  `type` VARCHAR(20) NOT NULL COMMENT '类型:juice/syrup/soda/fruit/herb/other',
  `description` TEXT COMMENT '描述',
  `color` VARCHAR(20) DEFAULT '#FFFFFF' COMMENT '颜色代码',
  `icon` VARCHAR(255) DEFAULT '' COMMENT '图标URL',
  `sort` INT DEFAULT 0 COMMENT '排序',
  `status` TINYINT DEFAULT 1 COMMENT '状态:0禁用 1启用',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='配料表';

-- 鸡尾酒创作表
CREATE TABLE IF NOT EXISTS `cocktail_creation` (
  `id` BIGINT PRIMARY KEY AUTO_INCREMENT,
  `user_id` BIGINT NOT NULL COMMENT '创作者ID',
  `name` VARCHAR(100) NOT NULL COMMENT '鸡尾酒名称',
  `description` TEXT COMMENT '描述/故事',
  `base_id` BIGINT COMMENT '基酒ID',
  `ingredients` JSON COMMENT '配料列表 [{id, amount, unit}]',
  `image_url` VARCHAR(500) DEFAULT '' COMMENT 'AI生成的图片URL',
  `image_prompt` TEXT COMMENT '生成图片的Prompt',
  `love_card_id` BIGINT DEFAULT NULL COMMENT '关联的恋爱卡片ID',
  `like_count` INT DEFAULT 0 COMMENT '点赞数',
  `view_count` INT DEFAULT 0 COMMENT '浏览数',
  `status` TINYINT DEFAULT 1 COMMENT '状态:0隐藏 1显示',
  `create_time` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `update_time` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_user_id` (`user_id`),
  INDEX `idx_base_id` (`base_id`),
  INDEX `idx_status` (`status`),
  INDEX `idx_create_time` (`create_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='鸡尾酒创作表';

-- =====================================================
-- 初始化数据
-- =====================================================

-- 初始化基酒数据
INSERT INTO `cocktail_base` (`name`, `name_en`, `type`, `description`, `color`, `alcohol_content`, `sort`) VALUES
('金酒', 'Gin', 'gin', '杜松子酒，经典鸡尾酒基酒', '#E8F4F8', 40.00, 1),
('伏特加', 'Vodka', 'vodka', '无色无味的烈酒，可塑性强', '#FFFFFF', 40.00, 2),
('朗姆酒', 'Rum', 'rum', '甘蔗蒸馏酒，热带风情', '#FFE4B5', 40.00, 3),
('威士忌', 'Whiskey', 'whiskey', '谷物蒸馏陈酿烈酒', '#D4A574', 43.00, 4),
('龙舌兰', 'Tequila', 'tequila', '墨西哥特产烈酒', '#F5F5DC', 38.00, 5),
('白兰地', 'Brandy', 'brandy', '葡萄蒸馏陈酿烈酒', '#CD853F', 40.00, 6);

-- 初始化配料数据
INSERT INTO `cocktail_ingredient` (`name`, `name_en`, `type`, `description`, `color`, `sort`) VALUES
('青柠汁', 'Lime Juice', 'juice', '新鲜青柠榨汁', '#90EE90', 1),
('柠檬汁', 'Lemon Juice', 'juice', '新鲜柠檬榨汁', '#FFFACD', 2),
('橙汁', 'Orange Juice', 'juice', '新鲜橙子榨汁', '#FFA500', 3),
('蔓越莓汁', 'Cranberry Juice', 'juice', '酸甜蔓越莓果汁', '#DC143C', 4),
('菠萝汁', 'Pineapple Juice', 'juice', '热带菠萝果汁', '#FFE135', 5),
('糖浆', 'Simple Syrup', 'syrup', '基础糖浆', '#FFFFFF', 10),
('石榴糖浆', 'Grenadine', 'syrup', '红石榴风味糖浆', '#FF4500', 11),
('蓝柑糖浆', 'Blue Curacao', 'syrup', '蓝色柑橘利口酒', '#1E90FF', 12),
('苏打水', 'Soda Water', 'soda', '碳酸苏打水', '#F0F8FF', 20),
('汤力水', 'Tonic Water', 'soda', '奎宁风味碳酸水', '#F5FFFA', 21),
('姜汁汽水', 'Ginger Ale', 'soda', '姜味碳酸饮料', '#F5DEB3', 22),
('薄荷叶', 'Mint Leaves', 'herb', '新鲜薄荷叶', '#98FB98', 30),
('青柠片', 'Lime Wedge', 'fruit', '青柠切片装饰', '#32CD32', 31),
('樱桃', 'Cherry', 'fruit', '鸡尾酒樱桃', '#FF0000', 32),
('橙皮', 'Orange Peel', 'fruit', '橙皮装饰', '#FF8C00', 33);

-- 插入示例恋爱卡片
INSERT INTO `love_card` (`user_id`, `recipient_name`, `content`, `card_style`, `background_color`, `is_anonymous`, `like_count`, `view_count`) VALUES
(1, '亲爱的', '遇见你是我最美丽的意外，愿时光温柔以待，愿我们永远相爱。', 'romantic', '#FF6B9D', 0, 128, 520),
(1, '宝贝', '你是我心中最亮的星，照亮我前行的路。', 'elegant', '#C084FC', 0, 89, 320),
(1, '', '愿你的每一天都充满阳光和微笑。', 'cute', '#FFB6C1', 1, 56, 180);

-- 插入示例鸡尾酒创作
INSERT INTO `cocktail_creation` (`user_id`, `name`, `description`, `base_id`, `ingredients`, `like_count`, `view_count`) VALUES
(1, '初恋的味道', '甜蜜中带着一丝青涩，像极了初恋的感觉。', 1, '[{"id":1,"amount":30,"unit":"ml"},{"id":6,"amount":15,"unit":"ml"},{"id":12,"amount":1,"unit":"片"}]', 88, 256),
(1, '星空之吻', '深邃的蓝色像夜空，倒映着我们的爱情故事。', 2, '[{"id":8,"amount":20,"unit":"ml"},{"id":9,"amount":60,"unit":"ml"},{"id":13,"amount":3,"unit":"片"}]', 66, 189);
