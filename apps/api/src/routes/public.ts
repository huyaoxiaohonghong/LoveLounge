import { Hono } from 'hono'
import { z } from 'zod'
import type {
  CocktailBase,
  CocktailIngredient,
  PortalOverview,
  PublicCocktailCreation,
  PublicLoveCard,
  PublicLoveCardSubmitResponse
} from '@lovelounge/shared'
import type { AppEnv } from '../types/env'
import {
  CACHE_KEYS,
  invalidateCocktailCache,
  invalidateLoveCardCache,
  kvGetJson,
  kvSetJson
} from '../lib/cache'
import {
  mapCocktailBase,
  mapCocktailCreation,
  mapCocktailIngredient,
  mapLoveCard,
  parsePositiveId
} from '../lib/db'
import { fail, ok } from '../lib/response'

const publicRoutes = new Hono<AppEnv>()

const ALLOWED_CARD_COLORS = new Set([
  '#E86A92',
  '#FF6B9D',
  '#C084FC',
  '#E6B87D',
  '#FFB6C1',
  '#F97316',
  '#4ECDC4',
  '#A29BFE',
  '#FBBF24',
  '#10B981'
])

const publicCardSubmitSchema = z.object({
  recipientName: z.string().trim().max(40, '收件人称呼最多 40 字').optional().default(''),
  content: z
    .string()
    .trim()
    .min(4, '请至少写下 4 个字的心动寄语')
    .max(500, '信笺正文最多 500 字'),
  cardStyle: z.enum(['romantic', 'cute', 'elegant', 'simple']).optional().default('romantic'),
  backgroundColor: z
    .string()
    .trim()
    .optional()
    .default('#E86A92')
    .transform((v) => (ALLOWED_CARD_COLORS.has(v.toUpperCase()) ? v.toUpperCase() : '#E86A92')),
  isAnonymous: z.number().int().min(0).max(1).optional().default(0),
  guestName: z.string().trim().max(30, '署名最多 30 字').optional().default(''),
  website: z.string().optional().default('') // Honeypot anti-bot field
})

function getClientIp(c: { req: { header: (name: string) => string | undefined } }): string {
  const raw = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'anonymous'
  return raw.split(',')[0].trim().slice(0, 64)
}

async function loadPublicBases(env: AppEnv['Bindings']): Promise<CocktailBase[]> {
  const cached = await kvGetJson<CocktailBase[]>(env.CACHE, CACHE_KEYS.cocktailBases)
  if (cached) return cached

  const res = await env.DB.prepare(
    'SELECT * FROM cocktail_base WHERE status = 1 ORDER BY sort ASC, id ASC'
  ).all<Record<string, unknown>>()
  const list = res.results.map(mapCocktailBase)
  await kvSetJson(env.CACHE, CACHE_KEYS.cocktailBases, list, 3600)
  return list
}

async function loadPublicIngredients(env: AppEnv['Bindings']): Promise<CocktailIngredient[]> {
  const cached = await kvGetJson<CocktailIngredient[]>(env.CACHE, CACHE_KEYS.cocktailIngredients)
  if (cached) return cached

  const res = await env.DB.prepare(
    'SELECT * FROM cocktail_ingredient WHERE status = 1 ORDER BY sort ASC, id ASC'
  ).all<Record<string, unknown>>()
  const list = res.results.map(mapCocktailIngredient)
  await kvSetJson(env.CACHE, CACHE_KEYS.cocktailIngredients, list, 3600)
  return list
}

async function loadPortalConfigFlags(db: D1Database) {
  const rows = await db
    .prepare(
      `SELECT config_key, config_value
       FROM sys_config
       WHERE config_key IN ('site_name', 'site_description', 'allow_public_card_submit', 'public_card_auto_approve')`
    )
    .all<{ config_key: string; config_value: string }>()
  return new Map(rows.results.map((r) => [r.config_key, r.config_value]))
}

// GET /api/public/portal (No auth required — KV cached overview for public website)
publicRoutes.get('/portal', async (c) => {
  const cached = await kvGetJson<PortalOverview>(c.env.CACHE, CACHE_KEYS.portalData)
  if (cached) {
    c.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
    return ok(c, cached)
  }

  const [siteMap, cardRows, cocktailRows, cardAgg, cocktailAgg, bases, ingredients] =
    await Promise.all([
      loadPortalConfigFlags(c.env.DB),
      c.env.DB.prepare(
        `SELECT lc.*, u.nickname as sender_nickname
         FROM love_card lc
         LEFT JOIN sys_user u ON u.id = lc.user_id
         WHERE lc.status = 1
         ORDER BY lc.like_count DESC, lc.create_time DESC
         LIMIT 60`
      ).all<Record<string, unknown>>(),
      c.env.DB.prepare(
        `SELECT cc.*, u.nickname as creator_nickname
         FROM cocktail_creation cc
         LEFT JOIN sys_user u ON u.id = cc.user_id
         WHERE cc.status = 1
         ORDER BY cc.like_count DESC, cc.create_time DESC
         LIMIT 60`
      ).all<Record<string, unknown>>(),
      c.env.DB.prepare(
        `SELECT COUNT(*) as total, COALESCE(SUM(like_count), 0) as likes, COALESCE(SUM(view_count), 0) as views
         FROM love_card WHERE status = 1`
      ).first<{ total: number; likes: number; views: number }>(),
      c.env.DB.prepare(
        `SELECT COUNT(*) as total, COALESCE(SUM(like_count), 0) as likes, COALESCE(SUM(view_count), 0) as views
         FROM cocktail_creation WHERE status = 1`
      ).first<{ total: number; likes: number; views: number }>(),
      loadPublicBases(c.env),
      loadPublicIngredients(c.env)
    ])

  const baseMap = new Map(bases.map((b) => [b.id, b]))
  const ingMap = new Map(ingredients.map((i) => [i.id, i.name]))

  // Strictly redact author identity when a card is marked anonymous
  const loveCards: PublicLoveCard[] = cardRows.results.map((row) => {
    const card = mapLoveCard(row)
    return {
      id: card.id,
      recipientName: card.recipientName,
      content: card.content,
      cardStyle: card.cardStyle,
      backgroundColor: card.backgroundColor,
      fontStyle: card.fontStyle,
      isAnonymous: card.isAnonymous,
      likeCount: card.likeCount,
      viewCount: card.viewCount,
      senderName: card.isAnonymous === 1 ? '匿名旅人' : card.senderNickname || '浪漫旅人',
      createTime: card.createTime
    }
  })

  const cocktails: PublicCocktailCreation[] = cocktailRows.results.map((row) => {
    const item = mapCocktailCreation(row)
    const base = baseMap.get(item.baseId)
    return {
      id: item.id,
      name: item.name,
      description: item.description,
      baseId: item.baseId,
      baseName: base?.name || '精选基酒',
      baseNameEn: base?.nameEn || 'Signature',
      baseColor: base?.color || '#C084FC',
      alcoholContent: base?.alcoholContent ?? 40,
      ingredients: item.ingredients.map((ing) => ({
        ...ing,
        name: ingMap.get(ing.id) || ing.name || '特调配料'
      })),
      imageUrl: item.imageUrl,
      likeCount: item.likeCount,
      viewCount: item.viewCount,
      creatorName: item.creatorNickname || '酒馆调酒师',
      createTime: item.createTime
    }
  })

  const overview: PortalOverview = {
    site: {
      name: siteMap.get('site_name') || 'LoveLounge',
      description: siteMap.get('site_description') || '恋与酒歌 - 浪漫星空下的文字与特调空间',
      allowPublicCardSubmit: siteMap.get('allow_public_card_submit') !== '0',
      publicCardAutoApprove: siteMap.get('public_card_auto_approve') !== '0'
    },
    stats: {
      loveCardCount: Number(cardAgg?.total ?? loveCards.length),
      cocktailCount: Number(cocktailAgg?.total ?? cocktails.length),
      totalLikes: Number(cardAgg?.likes ?? 0) + Number(cocktailAgg?.likes ?? 0),
      totalViews: Number(cardAgg?.views ?? 0) + Number(cocktailAgg?.views ?? 0),
      baseCount: bases.length
    },
    loveCards,
    cocktails,
    bases,
    ingredients
  }

  await kvSetJson(c.env.CACHE, CACHE_KEYS.portalData, overview, 120)
  c.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
  return ok(c, overview)
})

// POST /api/public/love-cards (Zero-login guest love letter submission with rate limit & moderation flag)
publicRoutes.post('/love-cards', async (c) => {
  const siteMap = await loadPortalConfigFlags(c.env.DB)
  if (siteMap.get('allow_public_card_submit') === '0') {
    return fail(c, '当前暂未开放游客公开投递，请稍后再来', 403, 403)
  }

  const body = await c.req.json().catch(() => null)
  const parsed = publicCardSubmitSchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, parsed.error.errors[0]?.message || '请检查信笺内容格式', 400)
  }

  const d = parsed.data
  // Silent honeypot check for automated spambots
  if (d.website.trim().length > 0) {
    return fail(c, '请求校验失败', 400)
  }

  // KV IP rate-limit: max 3 submissions per 10 minutes
  const ip = getClientIp(c)
  const limitKey = CACHE_KEYS.publicCardSubmitLimit(ip)
  const rateState = (await kvGetJson<{ count: number }>(c.env.CACHE, limitKey)) ?? { count: 0 }
  if (rateState.count >= 3) {
    return fail(c, '投递太频繁啦，稍作休息 10 分钟后再寄出新信笺吧', 429, 429)
  }

  const autoApprove = siteMap.get('public_card_auto_approve') !== '0'
  const status = autoApprove ? 1 : 2 // 1 = published, 2 = pending review
  const effectiveAnonymous = d.isAnonymous === 1 || !d.guestName ? 1 : 0
  const effectiveGuestName = effectiveAnonymous === 1 ? '' : d.guestName

  const insertRes = await c.env.DB.prepare(
    `INSERT INTO love_card
     (user_id, recipient_name, content, card_style, background_color, font_style, is_anonymous, guest_name, source, status)
     VALUES (0, ?, ?, ?, ?, 'default', ?, ?, 'public', ?)`
  )
    .bind(
      d.recipientName,
      d.content,
      d.cardStyle,
      d.backgroundColor,
      effectiveAnonymous,
      effectiveGuestName,
      status
    )
    .run()

  const newId = Number(insertRes.meta.last_row_id)
  await Promise.all([
    kvSetJson(c.env.CACHE, limitKey, { count: rateState.count + 1 }, 600),
    invalidateLoveCardCache(c.env.CACHE)
  ])

  const createdCard: PublicLoveCard = {
    id: newId,
    recipientName: d.recipientName,
    content: d.content,
    cardStyle: d.cardStyle,
    backgroundColor: d.backgroundColor,
    fontStyle: 'default',
    isAnonymous: effectiveAnonymous,
    likeCount: 0,
    viewCount: 0,
    senderName: effectiveAnonymous === 1 ? '匿名旅人' : effectiveGuestName,
    createTime: new Date().toISOString().replace('T', ' ').slice(0, 19)
  }

  const payload: PublicLoveCardSubmitResponse = {
    id: newId,
    status,
    published: autoApprove,
    ...(autoApprove ? { card: createdCard } : {})
  }

  return ok(
    c,
    payload,
    autoApprove ? '信笺已点亮并飞入爱情星河' : '信笺已投递成功，等待策展人审核后点亮星河'
  )
})

// POST /api/public/love-cards/:id/like (Rate-limited per IP in KV)
publicRoutes.post('/love-cards/:id/like', async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) {
    return fail(c, '无效的卡片 ID', 400)
  }

  const existing = await c.env.DB.prepare(
    'SELECT id, like_count FROM love_card WHERE id = ? AND status = 1'
  )
    .bind(id)
    .first<{ id: number; like_count: number }>()
  if (!existing) {
    return fail(c, '卡片不存在或未公开', 404, 404)
  }

  const ip = getClientIp(c)
  const limitKey = CACHE_KEYS.publicLikeLimit('card', id, ip)
  const recent = await c.env.CACHE.get(limitKey)
  if (recent) {
    return fail(c, '刚刚已经点过赞啦，稍后再来表达心动吧', 429, 429)
  }

  await c.env.DB.prepare(
    'UPDATE love_card SET like_count = like_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()

  await Promise.all([
    c.env.CACHE.put(limitKey, '1', { expirationTtl: 60 }),
    invalidateLoveCardCache(c.env.CACHE)
  ])

  return ok(c, { likeCount: Number(existing.like_count) + 1 }, '点赞成功')
})

// POST /api/public/love-cards/:id/view (Soft per-IP 30s dedupe)
publicRoutes.post('/love-cards/:id/view', async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) {
    return fail(c, '无效的卡片 ID', 400)
  }

  const ip = getClientIp(c)
  const dedupeKey = CACHE_KEYS.publicViewLimit('card', id, ip)
  if (await c.env.CACHE.get(dedupeKey)) {
    return ok(c, { counted: false })
  }

  const res = await c.env.DB.prepare(
    'UPDATE love_card SET view_count = view_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()
  if ((res.meta.changes ?? 0) === 0) {
    return fail(c, '卡片不存在或未公开', 404, 404)
  }

  await c.env.CACHE.put(dedupeKey, '1', { expirationTtl: 30 })
  return ok(c, { counted: true })
})

// POST /api/public/cocktails/:id/like (Rate-limited per IP in KV)
publicRoutes.post('/cocktails/:id/like', async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) {
    return fail(c, '无效的鸡尾酒 ID', 400)
  }

  const existing = await c.env.DB.prepare(
    'SELECT id, like_count FROM cocktail_creation WHERE id = ? AND status = 1'
  )
    .bind(id)
    .first<{ id: number; like_count: number }>()
  if (!existing) {
    return fail(c, '鸡尾酒不存在或未公开', 404, 404)
  }

  const ip = getClientIp(c)
  const limitKey = CACHE_KEYS.publicLikeLimit('cocktail', id, ip)
  const recent = await c.env.CACHE.get(limitKey)
  if (recent) {
    return fail(c, '刚刚已经点过赞啦，稍后再来微醺吧', 429, 429)
  }

  await c.env.DB.prepare(
    'UPDATE cocktail_creation SET like_count = like_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()

  await Promise.all([
    c.env.CACHE.put(limitKey, '1', { expirationTtl: 60 }),
    invalidateCocktailCache(c.env.CACHE)
  ])

  return ok(c, { likeCount: Number(existing.like_count) + 1 }, '点赞成功')
})

// POST /api/public/cocktails/:id/view (Soft per-IP 30s dedupe)
publicRoutes.post('/cocktails/:id/view', async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) {
    return fail(c, '无效的鸡尾酒 ID', 400)
  }

  const ip = getClientIp(c)
  const dedupeKey = CACHE_KEYS.publicViewLimit('cocktail', id, ip)
  if (await c.env.CACHE.get(dedupeKey)) {
    return ok(c, { counted: false })
  }

  const res = await c.env.DB.prepare(
    'UPDATE cocktail_creation SET view_count = view_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()
  if ((res.meta.changes ?? 0) === 0) {
    return fail(c, '鸡尾酒不存在或未公开', 404, 404)
  }

  await c.env.CACHE.put(dedupeKey, '1', { expirationTtl: 30 })
  return ok(c, { counted: true })
})

export default publicRoutes
