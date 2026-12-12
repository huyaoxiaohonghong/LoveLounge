-- ============================================================
-- LoveLounge Bespoke Cocktail Poster Cards (Nano Banana 3)
-- Migration: 0004_cocktail_posters.sql
-- Idempotent update: binds 3:4 R2 poster cards to cocktails 1..8 & registers in cms_file
-- ============================================================

-- 1. Bind bespoke R2 poster URLs & creative art-direction prompts to all 8 cocktails
UPDATE cocktail_creation
SET
  image_url = '/api/r2/posters/cocktails/cocktail-01-first-love.jpg',
  image_prompt = 'Nano Banana 3 · Botanical Pressed-Letter Coupe: luminous pale-jade gin & lime coupe with upward-curling lime peel ribbon, dewy mint sprigs, and backlit wax-sealed love letter engraving on matte #0C0B0A paper.',
  update_time = datetime('now')
WHERE id = 1;

UPDATE cocktail_creation
SET
  image_url = '/api/r2/posters/cocktails/cocktail-02-starlight-kiss.jpg',
  image_prompt = 'Nano Banana 3 · Observatory Nebula in Crystal: midnight-sapphire Blue Curacao & vodka fluted crystal glass with rising constellation bubbles, swirling Milky Way dust, crescent lime moon, and astrolabe linework.',
  update_time = datetime('now')
WHERE id = 2;

UPDATE cocktail_creation
SET
  image_url = '/api/r2/posters/cocktails/cocktail-03-island-mojito.jpg',
  image_prompt = 'Nano Banana 3 · Midnight Tide & Sea-Salt Breeze: frosted tall Collins glass with glowing lime wheels, mint sprigs, crushed ice, sea-foam soda mist, and engraved champagne-gold ocean waves.',
  update_time = datetime('now')
WHERE id = 3;

UPDATE cocktail_creation
SET
  image_url = '/api/r2/posters/cocktails/cocktail-04-amber-nostalgia-v2.jpg',
  image_prompt = 'Nano Banana 3 · Pure Crystal Ice & Vintage Vinyl Moonlight: faceted whiskey rocks glass with pure hand-carved crystal ice cube, warm orange peel ribbon, golden vinyl grooves, crescent moon, and starlight dust on matte #0C0B0A paper.',
  update_time = datetime('now')
WHERE id = 4;

UPDATE cocktail_creation
SET
  image_url = '/api/r2/posters/cocktails/cocktail-05-tequila-sunset.jpg',
  image_prompt = 'Nano Banana 3 · Desert Horizon Eclipse in Glass: jewel-toned tangerine orange juice to pomegranate grenadine gradient highball crowned with a crimson cherry on a brass pick before gold-engraved desert horizon rays.',
  update_time = datetime('now')
WHERE id = 5;

UPDATE cocktail_creation
SET
  image_url = '/api/r2/posters/cocktails/cocktail-06-velvet-brandy.jpg',
  image_prompt = 'Nano Banana 3 · Midnight Velvet Curtain & Bedside Moonlight: ruby-mahogany brandy & cranberry snifter on dark walnut with candied orange peel, burgundy velvet drapery, and crescent-moon aromatic vapor.',
  update_time = datetime('now')
WHERE id = 6;

UPDATE cocktail_creation
SET
  image_url = '/api/r2/posters/cocktails/cocktail-07-moonlight-tonic.jpg',
  image_prompt = 'Nano Banana 3 · Quinine Luminescence Under Lunar Phases: balloon Copa gin & tonic glass with pale silver-blue luminescence, lime wheels, mint, juniper berries, and vertical lunar-phase gold embossing.',
  update_time = datetime('now')
WHERE id = 7;

UPDATE cocktail_creation
SET
  image_url = '/api/r2/posters/cocktails/cocktail-08-peach-nebula.jpg',
  image_prompt = 'Nano Banana 3 · Rose-Gold Cloud & Sparkling Comet: slender crystal coupe swirling with blush-rose pineapple & grenadine gradient, pastel velvet foam, crimson cherry star pin, and rose-gold comet trails.',
  update_time = datetime('now')
WHERE id = 8;

-- 2. Register poster assets idempotently in R2 file metadata table (cms_file)
INSERT INTO cms_file (name, original_name, path, url, size, type, storage_type, user_id, deleted)
SELECT 'cocktail-01-first-love.jpg', '初恋的味道-海报卡片.jpg', 'posters/cocktails/cocktail-01-first-love.jpg', '/api/r2/posters/cocktails/cocktail-01-first-love.jpg', 292438, 'image/jpeg', 'r2', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM cms_file WHERE path = 'posters/cocktails/cocktail-01-first-love.jpg' AND deleted = 0);

INSERT INTO cms_file (name, original_name, path, url, size, type, storage_type, user_id, deleted)
SELECT 'cocktail-02-starlight-kiss.jpg', '星空之吻-海报卡片.jpg', 'posters/cocktails/cocktail-02-starlight-kiss.jpg', '/api/r2/posters/cocktails/cocktail-02-starlight-kiss.jpg', 259837, 'image/jpeg', 'r2', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM cms_file WHERE path = 'posters/cocktails/cocktail-02-starlight-kiss.jpg' AND deleted = 0);

INSERT INTO cms_file (name, original_name, path, url, size, type, storage_type, user_id, deleted)
SELECT 'cocktail-03-island-mojito.jpg', '海岛微风莫吉托-海报卡片.jpg', 'posters/cocktails/cocktail-03-island-mojito.jpg', '/api/r2/posters/cocktails/cocktail-03-island-mojito.jpg', 342305, 'image/jpeg', 'r2', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM cms_file WHERE path = 'posters/cocktails/cocktail-03-island-mojito.jpg' AND deleted = 0);

INSERT INTO cms_file (name, original_name, path, url, size, type, storage_type, user_id, deleted)
SELECT 'cocktail-04-amber-nostalgia-v2.jpg', '琥珀旧梦-海报卡片.jpg', 'posters/cocktails/cocktail-04-amber-nostalgia-v2.jpg', '/api/r2/posters/cocktails/cocktail-04-amber-nostalgia-v2.jpg', 375788, 'image/jpeg', 'r2', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM cms_file WHERE path = 'posters/cocktails/cocktail-04-amber-nostalgia-v2.jpg' AND deleted = 0);

INSERT INTO cms_file (name, original_name, path, url, size, type, storage_type, user_id, deleted)
SELECT 'cocktail-05-tequila-sunset.jpg', '落日龙舌兰-海报卡片.jpg', 'posters/cocktails/cocktail-05-tequila-sunset.jpg', '/api/r2/posters/cocktails/cocktail-05-tequila-sunset.jpg', 347201, 'image/jpeg', 'r2', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM cms_file WHERE path = 'posters/cocktails/cocktail-05-tequila-sunset.jpg' AND deleted = 0);

INSERT INTO cms_file (name, original_name, path, url, size, type, storage_type, user_id, deleted)
SELECT 'cocktail-06-velvet-brandy.jpg', '丝绒晚安白兰地-海报卡片.jpg', 'posters/cocktails/cocktail-06-velvet-brandy.jpg', '/api/r2/posters/cocktails/cocktail-06-velvet-brandy.jpg', 224516, 'image/jpeg', 'r2', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM cms_file WHERE path = 'posters/cocktails/cocktail-06-velvet-brandy.jpg' AND deleted = 0);

INSERT INTO cms_file (name, original_name, path, url, size, type, storage_type, user_id, deleted)
SELECT 'cocktail-07-moonlight-tonic.jpg', '杜松子月光汤力-海报卡片.jpg', 'posters/cocktails/cocktail-07-moonlight-tonic.jpg', '/api/r2/posters/cocktails/cocktail-07-moonlight-tonic.jpg', 283369, 'image/jpeg', 'r2', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM cms_file WHERE path = 'posters/cocktails/cocktail-07-moonlight-tonic.jpg' AND deleted = 0);

INSERT INTO cms_file (name, original_name, path, url, size, type, storage_type, user_id, deleted)
SELECT 'cocktail-08-peach-nebula.jpg', '蜜桃星云特调-海报卡片.jpg', 'posters/cocktails/cocktail-08-peach-nebula.jpg', '/api/r2/posters/cocktails/cocktail-08-peach-nebula.jpg', 273068, 'image/jpeg', 'r2', 1, 0
WHERE NOT EXISTS (SELECT 1 FROM cms_file WHERE path = 'posters/cocktails/cocktail-08-peach-nebula.jpg' AND deleted = 0);
