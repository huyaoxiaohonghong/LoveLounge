import { Hono } from 'hono'
import type {
  CocktailBase,
  CocktailIngredient,
  PortalOverview,
  PublicCocktailCreation,
  PublicLoveCard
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
  mapLoveCard
} from '../lib/db'
import { fail, ok } from '../lib/response'

const publicRoutes = new Hono<AppEnv>()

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

// GET /api/public/portal (No auth required — KV cached overview for public website)
publicRoutes.get('/portal', async (c) => {
  const cached = await kvGetJson<PortalOverview>(c.env.CACHE, CACHE_KEYS.portalData)
  if (cached) {
    c.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
    return ok(c, cached)
  }

  const [siteRows, cardRows, cocktailRows, cardAgg, cocktailAgg, bases, ingredients] =
    await Promise.all([
      c.env.DB.prepare(
        `SELECT config_key, config_value
         FROM sys_config
         WHERE config_key IN ('site_name', 'site_description')`
      ).all<{ config_key: string; config_value: string }>(),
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

  const siteMap = new Map(siteRows.results.map((r) => [r.config_key, r.config_value]))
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
      description: siteMap.get('site_description') || '恋与酒歌 - 浪漫星空下的文字与特调空间'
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

// POST /api/public/love-cards/:id/like (Rate-limited per IP in KV)
publicRoutes.post('/love-cards/:id/like', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) {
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

// POST /api/public/love-cards/:id/view
publicRoutes.post('/love-cards/:id/view', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return fail(c, '无效的卡片 ID', 400)
  }

  const res = await c.env.DB.prepare(
    'UPDATE love_card SET view_count = view_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()
  if ((res.meta.changes ?? 0) === 0) {
    return fail(c, '卡片不存在或未公开', 404, 404)
  }

  return ok(c, null)
})

// POST /api/public/cocktails/:id/like (Rate-limited per IP in KV)
publicRoutes.post('/cocktails/:id/like', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) {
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

// POST /api/public/cocktails/:id/view
publicRoutes.post('/cocktails/:id/view', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) {
    return fail(c, '无效的鸡尾酒 ID', 400)
  }

  const res = await c.env.DB.prepare(
    'UPDATE cocktail_creation SET view_count = view_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()
  if ((res.meta.changes ?? 0) === 0) {
    return fail(c, '鸡尾酒不存在或未公开', 404, 404)
  }

  return ok(c, null)
})

export default publicRoutes
