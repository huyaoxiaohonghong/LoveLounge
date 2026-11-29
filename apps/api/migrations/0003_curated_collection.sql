-- ============================================================
-- LoveLounge Curated Salon Collection & Love-Card x Cocktail Pairing
-- Migration: 0003_curated_collection.sql
-- Safe idempotent expansion: 12 curated love cards + 8 cocktails across all 6 spirits
-- ============================================================

-- 1. Expand Curated Love Cards (IDs 4..12 covering all 4 styles & jewel-toned palette)
INSERT OR IGNORE INTO love_card
  (id, user_id, recipient_name, content, card_style, background_color, font_style, is_anonymous, guest_name, source, like_count, view_count, status)
VALUES
  (4, 1, '晚风里的你', '如果把银河折进玻璃杯里，我想第一口甜留给初见，余下的微醺都留给和你共度的漫长夜晚。', 'romantic', '#E86A92', 'default', 0, '', 'admin', 114, 412, 1),
  (5, 1, '月光收藏家', '山川湖海都太遥远，我只偏爱此刻灯火微暖，你在桌对面轻轻碰响我的酒杯。', 'elegant', '#E6B87D', 'default', 0, '', 'admin', 96, 358, 1),
  (6, 1, '小草莓', '今天也偷偷把你放进心动备忘录第一行啦，明天、后天、以及每个微风拂面的傍晚都要一起散步！', 'cute', '#FFB6C1', 'default', 0, '', 'admin', 82, 294, 1),
  (7, 1, '旧时光', '我们走过许多热闹的街角，但最难忘的，还是雨夜里共撑一把伞、沉默却安心的五分钟。', 'simple', '#4ECDC4', 'default', 0, '', 'admin', 75, 265, 1),
  (8, 1, '盛夏的海岸', '把青柠与海盐摇匀，就像把那年夏天你回头一笑时，空气里噼啪作响的气泡全收进怀里。', 'romantic', '#F97316', 'default', 0, '', 'admin', 103, 386, 1),
  (9, 1, '失眠的星辰', '愿你在疲惫的深夜里，总能推开一扇亮着暖黄灯光的门，有人为你留着一杯恰到好处的温柔。', 'elegant', '#A29BFE', 'default', 1, '', 'admin', 91, 319, 1),
  (10, 1, '玫瑰先生', '世间万千浪漫各有配方，而我的独家秘方只有两味：一半是你眼底的光，一半是此刻不急不缓的心跳。', 'romantic', '#E86A92', 'default', 0, '', 'admin', 118, 445, 1),
  (11, 1, '远方的旅人', '哪怕暂时隔着山海与时差，只要抬头望见同一片丝绒夜空，我就觉得我们正并肩坐在一起。', 'simple', '#FBBF24', 'default', 1, '', 'admin', 68, 241, 1),
  (12, 1, '心动频率', '不用刻意寻找流星，因为从你出现的那一刻起，我的宇宙每天都在下温柔的星雨。', 'cute', '#C084FC', 'default', 0, '', 'admin', 87, 308, 1);

-- 2. Link existing seeded cocktails (#1, #2) to companion Love Cards
UPDATE cocktail_creation SET love_card_id = 1 WHERE id = 1 AND love_card_id IS NULL;
UPDATE cocktail_creation SET love_card_id = 2 WHERE id = 2 AND love_card_id IS NULL;

-- 3. Expand Signature Cocktails across all 6 classic spirits (Rum, Whiskey, Tequila, Brandy, Gin, Vodka)
INSERT OR IGNORE INTO cocktail_creation
  (id, user_id, name, description, base_id, ingredients, image_url, image_prompt, love_card_id, like_count, view_count, status)
VALUES
  (
    3, 1, '海岛微风莫吉托',
    '白朗姆与新鲜薄荷叶在青柠气泡间轻盈舒展，像盛夏海风拂过发梢时的怦然心动。',
    3,
    '[{"id":1,"amount":25,"unit":"ml"},{"id":6,"amount":15,"unit":"ml"},{"id":9,"amount":80,"unit":"ml"},{"id":12,"amount":6,"unit":"片"},{"id":13,"amount":2,"unit":"片"}]',
    '', '', 8, 112, 342, 1
  ),
  (
    4, 1, '琥珀旧梦',
    '陈年威士忌邂逅现榨柠檬与细腻姜汁气泡，一缕橙皮清香在尾调缓缓沉入琥珀色夜色。',
    4,
    '[{"id":2,"amount":20,"unit":"ml"},{"id":6,"amount":10,"unit":"ml"},{"id":11,"amount":60,"unit":"ml"},{"id":15,"amount":1,"unit":"片"}]',
    '', '', 5, 129, 418, 1
  ),
  (
    5, 1, '落日龙舌兰',
    '龙舌兰的热烈碰上鲜橙汁与一抹红石榴糖浆的渐变霞光，把黄昏最炽热的余晖留在杯中。',
    5,
    '[{"id":3,"amount":60,"unit":"ml"},{"id":7,"amount":15,"unit":"ml"},{"id":14,"amount":1,"unit":"个"}]',
    '', '', 10, 94, 287, 1
  ),
  (
    6, 1, '丝绒晚安白兰地',
    '葡萄蒸馏陈酿白兰地揉合酸甜蔓越莓与微涩橙香，入口温润绵长，专为深夜促膝长谈而调。',
    6,
    '[{"id":4,"amount":45,"unit":"ml"},{"id":2,"amount":15,"unit":"ml"},{"id":6,"amount":10,"unit":"ml"},{"id":15,"amount":1,"unit":"片"}]',
    '', '', 9, 108, 365, 1
  ),
  (
    7, 1, '杜松子月光汤力',
    '清冽金酒与奎宁汤力水织出细密星泡，点缀青柠与薄荷，干净透明得像月光下的悄悄话。',
    1,
    '[{"id":10,"amount":90,"unit":"ml"},{"id":1,"amount":15,"unit":"ml"},{"id":13,"amount":2,"unit":"片"},{"id":12,"amount":3,"unit":"片"}]',
    '', '', 4, 99, 310, 1
  ),
  (
    8, 1, '蜜桃星云特调',
    '伏特加托起热带菠萝与红石榴的粉金渐层，轻盈甜美而不腻，是献给少女心事的微醺云朵。',
    2,
    '[{"id":5,"amount":50,"unit":"ml"},{"id":4,"amount":30,"unit":"ml"},{"id":7,"amount":10,"unit":"ml"},{"id":14,"amount":1,"unit":"个"}]',
    '', '', 6, 105, 329, 1
  );
