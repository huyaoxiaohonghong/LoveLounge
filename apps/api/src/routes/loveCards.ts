import { Hono } from 'hono'
import { z } from 'zod'
import type { LoveCard, OptimizeMessageStyle } from '@lovelounge/shared'
import type { AppEnv } from '../types/env'
import { redactSecrets } from '../lib/crypto'
import { escapeLike, mapLoveCard, parsePagination, parsePositiveId } from '../lib/db'
import { buildPageResult, fail, ok } from '../lib/response'
import {
  CACHE_KEYS,
  checkAndBumpUserAiLimit,
  invalidateLoveCardCache,
  kvDelete,
  kvGetJson,
  kvPutWithTtl,
  kvSetJson
} from '../lib/cache'
import { authMiddleware, isAdmin, requirePermission } from '../middleware/auth'
import { optimizeLoveMessage } from '../services/ai'

const loveCards = new Hono<AppEnv>()
loveCards.use('*', authMiddleware)

const cardSchema = z.object({
  recipientName: z.string().max(50).optional().default(''),
  content: z.string().min(1, '留言内容不能为空').max(2000),
  cardStyle: z.enum(['romantic', 'cute', 'elegant', 'simple']).optional().default('romantic'),
  backgroundColor: z.string().max(30).optional().default('#E86A92'),
  fontStyle: z.string().max(30).optional().default('default'),
  isAnonymous: z.number().int().min(0).max(1).optional().default(0),
  status: z.number().int().min(0).max(2).optional().default(1)
})

// GET /api/love-cards/galaxy (Cached in Workers KV)
loveCards.get('/galaxy', async (c) => {
  const cached = await kvGetJson<LoveCard[]>(c.env.CACHE, CACHE_KEYS.galaxyCards)
  if (cached) {
    return ok(c, cached)
  }

  const res = await c.env.DB.prepare(
    `SELECT lc.*, u.nickname as sender_nickname
     FROM love_card lc
     LEFT JOIN sys_user u ON u.id = lc.user_id
     WHERE lc.status = 1
     ORDER BY lc.like_count DESC, lc.create_time DESC
     LIMIT 100`
  ).all<Record<string, unknown>>()

  const cards = res.results.map((row) => {
    const mapped = mapLoveCard(row)
    if (mapped.isAnonymous === 1) {
      mapped.senderNickname = '匿名旅人'
      mapped.userId = 0
    }
    return mapped
  })
  await kvSetJson(c.env.CACHE, CACHE_KEYS.galaxyCards, cards, 120)
  return ok(c, cards)
})

// POST /api/love-cards/optimize-message
loveCards.post('/optimize-message', requirePermission('love:card:add'), async (c) => {
  const user = c.get('user')!
  const body = (await c.req.json().catch(() => ({}))) as { message?: string; style?: OptimizeMessageStyle }
  const trimmed = body.message?.trim() ?? ''
  if (!trimmed) {
    return fail(c, '留言内容不能为空', 400)
  }
  if (trimmed.length > 2000) {
    return fail(c, '留言内容不能超过 2000 字', 400)
  }
  if (!(await checkAndBumpUserAiLimit(c.env.CACHE, user.userId))) {
    return fail(c, 'AI 润色请求过于频繁，请稍后再试', 429, 429)
  }

  try {
    const result = await optimizeLoveMessage(c.env, user.userId, trimmed, body.style || 'romantic')
    return ok(c, result, '留言优化成功')
  } catch (err) {
    return fail(c, err instanceof Error ? redactSecrets(err.message) : 'AI 优化失败', 500)
  }
})

// GET /api/love-cards (Admins can moderate all cards including public submissions; regular users see only their own)
loveCards.get('/', requirePermission('love:card:list'), async (c) => {
  const user = c.get('user')!
  const query = c.req.query()
  const { current, size, offset } = parsePagination(query)

  const where: string[] = []
  const params: unknown[] = []

  if (!isAdmin(user) || query.scope === 'mine') {
    where.push('lc.user_id = ?')
    params.push(user.userId)
  }
  if (query.source === 'public' || query.source === 'admin') {
    where.push('lc.source = ?')
    params.push(query.source)
  }
  if (query.content) {
    const pat = `%${escapeLike(query.content)}%`
    where.push("(lc.content LIKE ? ESCAPE '\\' OR lc.recipient_name LIKE ? ESCAPE '\\' OR lc.guest_name LIKE ? ESCAPE '\\')")
    params.push(pat, pat, pat)
  }
  if (query.status !== undefined && query.status !== '') {
    where.push('lc.status = ?')
    params.push(Number(query.status))
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''
  const [countRow, listRes] = await Promise.all([
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM love_card lc ${whereSql}`)
      .bind(...params)
      .first<{ total: number }>(),
    c.env.DB.prepare(
      `SELECT lc.*, u.nickname as sender_nickname
       FROM love_card lc
       LEFT JOIN sys_user u ON u.id = lc.user_id
       ${whereSql}
       ORDER BY CASE WHEN lc.status = 2 THEN 0 ELSE 1 END, lc.create_time DESC, lc.id DESC
       LIMIT ? OFFSET ?`
    )
      .bind(...params, size, offset)
      .all<Record<string, unknown>>()
  ])

  return ok(c, buildPageResult(current, size, Number(countRow?.total ?? 0), listRes.results.map(mapLoveCard)))
})

// GET /api/love-cards/:id
loveCards.get('/:id', requirePermission('love:card:query'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的卡片 ID', 400)

  const row = await c.env.DB.prepare(
    `SELECT lc.*, u.nickname as sender_nickname
     FROM love_card lc
     LEFT JOIN sys_user u ON u.id = lc.user_id
     WHERE lc.id = ?`
  )
    .bind(id)
    .first<Record<string, unknown>>()

  if (!row) return fail(c, '卡片不存在', 404)
  if (Number(row.status) !== 1 && Number(row.user_id) !== user.userId && !isAdmin(user)) {
    return fail(c, '无权查看此卡片', 403, 403)
  }

  await c.env.DB.prepare('UPDATE love_card SET view_count = view_count + 1 WHERE id = ?').bind(id).run()
  const card = mapLoveCard(row)
  card.viewCount += 1
  if (card.isAnonymous === 1 && !isAdmin(user) && Number(row.user_id) !== user.userId) {
    card.senderNickname = '匿名旅人'
    card.userId = 0
  }
  return ok(c, card)
})

// POST /api/love-cards
loveCards.post('/', requirePermission('love:card:add'), async (c) => {
  const user = c.get('user')!
  const body = await c.req.json().catch(() => null)
  const parsed = cardSchema.safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `INSERT INTO love_card (user_id, recipient_name, content, card_style, background_color, font_style, is_anonymous, source, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', ?)`
  )
    .bind(user.userId, d.recipientName, d.content, d.cardStyle, d.backgroundColor, d.fontStyle, d.isAnonymous, d.status)
    .run()

  await invalidateLoveCardCache(c.env.CACHE)
  return ok(c, { id: Number(res.meta.last_row_id) }, '创建成功')
})

// PUT /api/love-cards/:id/status (Quick publish / approve / hide moderation)
loveCards.put('/:id/status', requirePermission('love:card:edit'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的卡片 ID', 400)

  const existing = await c.env.DB.prepare('SELECT user_id FROM love_card WHERE id = ?')
    .bind(id)
    .first<{ user_id: number }>()
  if (!existing) return fail(c, '卡片不存在', 404)
  if (existing.user_id !== user.userId && !isAdmin(user)) {
    return fail(c, '无权修改他人的恋爱卡片', 403, 403)
  }

  const body = (await c.req.json().catch(() => ({}))) as { status?: number }
  const status = Number(body.status)
  if (![0, 1, 2].includes(status)) {
    return fail(c, '状态值无效（0隐藏 1公开 2待审核）', 400)
  }

  await c.env.DB.prepare(`UPDATE love_card SET status = ?, update_time = datetime('now') WHERE id = ?`)
    .bind(status, id)
    .run()
  await invalidateLoveCardCache(c.env.CACHE)
  return ok(c, { status }, status === 1 ? '卡片已公开展示' : status === 2 ? '已置为待审核' : '卡片已隐藏')
})

// PUT /api/love-cards/:id (Ownership check prevents IDOR)
loveCards.put('/:id', requirePermission('love:card:edit'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的卡片 ID', 400)

  const existing = await c.env.DB.prepare('SELECT user_id FROM love_card WHERE id = ?')
    .bind(id)
    .first<{ user_id: number }>()
  if (!existing) return fail(c, '卡片不存在', 404)
  if (existing.user_id !== user.userId && !isAdmin(user)) {
    return fail(c, '无权修改他人的恋爱卡片', 403, 403)
  }

  const body = await c.req.json().catch(() => null)
  const parsed = cardSchema.partial().safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  await c.env.DB.prepare(
    `UPDATE love_card
     SET recipient_name = COALESCE(?, recipient_name),
         content = COALESCE(?, content),
         card_style = COALESCE(?, card_style),
         background_color = COALESCE(?, background_color),
         font_style = COALESCE(?, font_style),
         is_anonymous = COALESCE(?, is_anonymous),
         status = COALESCE(?, status),
         update_time = datetime('now')
     WHERE id = ?`
  )
    .bind(
      d.recipientName ?? null,
      d.content ?? null,
      d.cardStyle ?? null,
      d.backgroundColor ?? null,
      d.fontStyle ?? null,
      d.isAnonymous ?? null,
      d.status ?? null,
      id
    )
    .run()

  await invalidateLoveCardCache(c.env.CACHE)
  return ok(c, null, '更新成功')
})

// DELETE /api/love-cards/:id (Ownership check prevents IDOR)
loveCards.delete('/:id', requirePermission('love:card:delete'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的卡片 ID', 400)

  const existing = await c.env.DB.prepare('SELECT user_id FROM love_card WHERE id = ?')
    .bind(id)
    .first<{ user_id: number }>()
  if (!existing) return fail(c, '卡片不存在', 404)
  if (existing.user_id !== user.userId && !isAdmin(user)) {
    return fail(c, '无权删除他人的恋爱卡片', 403, 403)
  }

  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE cocktail_creation SET love_card_id = NULL WHERE love_card_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM love_card WHERE id = ?').bind(id)
  ])
  await Promise.all([
    invalidateLoveCardCache(c.env.CACHE),
    kvDelete(c.env.CACHE, CACHE_KEYS.galaxyCocktails)
  ])
  return ok(c, null, '删除成功')
})

// POST /api/love-cards/:id/like
loveCards.post('/:id/like', async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的卡片 ID', 400)

  const existing = await c.env.DB.prepare(
    'SELECT id, user_id, status FROM love_card WHERE id = ?'
  )
    .bind(id)
    .first<{ id: number; user_id: number; status: number }>()
  if (!existing) return fail(c, '卡片不存在', 404)
  if (Number(existing.status) !== 1 && Number(existing.user_id) !== user.userId && !isAdmin(user)) {
    return fail(c, '无法点赞他人未公开的恋爱卡片', 403, 403)
  }

  const limitKey = CACHE_KEYS.userLikeLimit('card', id, user.userId)
  if (await c.env.CACHE.get(limitKey)) {
    return fail(c, '刚刚已经点过赞啦，请稍后再试', 429, 429)
  }

  await c.env.DB.prepare('UPDATE love_card SET like_count = like_count + 1 WHERE id = ?')
    .bind(id)
    .run()
  await Promise.all([
    kvPutWithTtl(c.env.CACHE, limitKey, '1', 60),
    invalidateLoveCardCache(c.env.CACHE)
  ])
  return ok(c, null, '点赞成功')
})

export default loveCards
