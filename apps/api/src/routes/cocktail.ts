import { Hono } from 'hono'
import { z } from 'zod'
import type { CocktailBase, CocktailCreation, CocktailIngredient } from '@lovelounge/shared'
import type { AppEnv } from '../types/env'
import {
  mapCocktailBase,
  mapCocktailCreation,
  mapCocktailIngredient,
  parsePagination,
  parsePositiveId
} from '../lib/db'
import { buildPageResult, fail, ok } from '../lib/response'
import { CACHE_KEYS, invalidateCocktailCache, kvGetJson, kvSetJson } from '../lib/cache'
import { authMiddleware, isAdmin, requirePermission } from '../middleware/auth'
import { generateCocktailArtwork } from '../services/ai'

const cocktail = new Hono<AppEnv>()
cocktail.use('*', authMiddleware)

const ingredientItemSchema = z.object({
  id: z.number().int(),
  amount: z.number().positive(),
  unit: z.string().min(1).max(20),
  name: z.string().optional()
})

const creationSchema = z.object({
  name: z.string().min(1, '请输入鸡尾酒名称').max(100),
  description: z.string().max(1000).optional().default(''),
  baseId: z.number().int().positive('请选择基酒'),
  ingredients: z.array(ingredientItemSchema).optional().default([]),
  imageUrl: z.string().max(1000).optional().default(''),
  imagePrompt: z.string().max(2000).optional().default(''),
  loveCardId: z.number().int().nullable().optional(),
  status: z.number().int().min(0).max(1).optional().default(1)
})

async function getBasesCached(env: AppEnv['Bindings']): Promise<CocktailBase[]> {
  const cached = await kvGetJson<CocktailBase[]>(env.CACHE, CACHE_KEYS.cocktailBases)
  if (cached) return cached

  const res = await env.DB.prepare(
    'SELECT * FROM cocktail_base WHERE status = 1 ORDER BY sort ASC, id ASC'
  ).all<Record<string, unknown>>()
  const list = res.results.map(mapCocktailBase)
  await kvSetJson(env.CACHE, CACHE_KEYS.cocktailBases, list, 3600)
  return list
}

async function getIngredientsCached(env: AppEnv['Bindings']): Promise<CocktailIngredient[]> {
  const cached = await kvGetJson<CocktailIngredient[]>(env.CACHE, CACHE_KEYS.cocktailIngredients)
  if (cached) return cached

  const res = await env.DB.prepare(
    'SELECT * FROM cocktail_ingredient WHERE status = 1 ORDER BY sort ASC, id ASC'
  ).all<Record<string, unknown>>()
  const list = res.results.map(mapCocktailIngredient)
  await kvSetJson(env.CACHE, CACHE_KEYS.cocktailIngredients, list, 3600)
  return list
}

// GET /api/cocktail/bases
cocktail.get('/bases', async (c) => {
  return ok(c, await getBasesCached(c.env))
})

// GET /api/cocktail/ingredients
cocktail.get('/ingredients', async (c) => {
  return ok(c, await getIngredientsCached(c.env))
})

// GET /api/cocktail/galaxy (Cached in Workers KV)
cocktail.get('/galaxy', async (c) => {
  const cached = await kvGetJson<CocktailCreation[]>(c.env.CACHE, CACHE_KEYS.galaxyCocktails)
  if (cached) return ok(c, cached)

  const [res, bases] = await Promise.all([
    c.env.DB.prepare(
      `SELECT cc.*, u.nickname as creator_nickname
       FROM cocktail_creation cc
       LEFT JOIN sys_user u ON u.id = cc.user_id
       WHERE cc.status = 1
       ORDER BY cc.like_count DESC, cc.create_time DESC
       LIMIT 100`
    ).all<Record<string, unknown>>(),
    getBasesCached(c.env)
  ])

  const baseNameMap = new Map(bases.map((b) => [b.id, b.name]))
  const list = res.results.map((row) => {
    const item = mapCocktailCreation(row)
    item.baseName = baseNameMap.get(item.baseId)
    return item
  })

  await kvSetJson(c.env.CACHE, CACHE_KEYS.galaxyCocktails, list, 120)
  return ok(c, list)
})

// GET /api/cocktail/creations (Admins see all cocktails including hidden; regular users see their own)
cocktail.get('/creations', requirePermission('cocktail:creation:list'), async (c) => {
  const user = c.get('user')!
  const query = c.req.query()
  const { current, size, offset } = parsePagination(query)

  const where: string[] = []
  const params: unknown[] = []

  if (!isAdmin(user) || query.scope === 'mine') {
    where.push('cc.user_id = ?')
    params.push(user.userId)
  }
  if (query.status !== undefined && query.status !== '') {
    where.push('cc.status = ?')
    params.push(Number(query.status))
  }
  if (query.name) {
    where.push('(cc.name LIKE ? OR cc.description LIKE ?)')
    params.push(`%${query.name}%`, `%${query.name}%`)
  }
  if (query.baseId) {
    where.push('cc.base_id = ?')
    params.push(Number(query.baseId))
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''
  const [countRow, listRes, bases, ingredients] = await Promise.all([
    c.env.DB.prepare(`SELECT COUNT(*) as total FROM cocktail_creation cc ${whereSql}`)
      .bind(...params)
      .first<{ total: number }>(),
    c.env.DB.prepare(
      `SELECT cc.*, u.nickname as creator_nickname
       FROM cocktail_creation cc
       LEFT JOIN sys_user u ON u.id = cc.user_id
       ${whereSql}
       ORDER BY cc.create_time DESC, cc.id DESC
       LIMIT ? OFFSET ?`
    )
      .bind(...params, size, offset)
      .all<Record<string, unknown>>(),
    getBasesCached(c.env),
    getIngredientsCached(c.env)
  ])

  const baseNameMap = new Map(bases.map((b) => [b.id, b.name]))
  const ingNameMap = new Map(ingredients.map((i) => [i.id, i.name]))
  const records = listRes.results.map((row) => {
    const item = mapCocktailCreation(row)
    item.baseName = baseNameMap.get(item.baseId)
    item.ingredients = item.ingredients.map((ing) => ({
      ...ing,
      name: ingNameMap.get(ing.id) || ing.name
    }))
    return item
  })

  return ok(c, buildPageResult(current, size, Number(countRow?.total ?? 0), records))
})

// GET /api/cocktail/creations/:id
cocktail.get('/creations/:id', requirePermission('cocktail:creation:query'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的创作 ID', 400)

  const row = await c.env.DB.prepare(
    `SELECT cc.*, u.nickname as creator_nickname
     FROM cocktail_creation cc
     LEFT JOIN sys_user u ON u.id = cc.user_id
     WHERE cc.id = ?`
  )
    .bind(id)
    .first<Record<string, unknown>>()

  if (!row) return fail(c, '创作不存在', 404)
  if (Number(row.status) !== 1 && Number(row.user_id) !== user.userId && !isAdmin(user)) {
    return fail(c, '无权查看此创作', 403, 403)
  }

  await c.env.DB.prepare('UPDATE cocktail_creation SET view_count = view_count + 1 WHERE id = ?').bind(id).run()
  const [bases, ingredients] = await Promise.all([getBasesCached(c.env), getIngredientsCached(c.env)])

  const item = mapCocktailCreation(row)
  item.viewCount += 1
  item.baseName = bases.find((b) => b.id === item.baseId)?.name
  const ingMap = new Map(ingredients.map((i) => [i.id, i.name]))
  item.ingredients = item.ingredients.map((ing) => ({ ...ing, name: ingMap.get(ing.id) || ing.name }))

  return ok(c, item)
})

// POST /api/cocktail/creations
cocktail.post('/creations', requirePermission('cocktail:creation:add'), async (c) => {
  const user = c.get('user')!
  const body = await c.req.json().catch(() => null)
  const parsed = creationSchema.safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `INSERT INTO cocktail_creation
     (user_id, name, description, base_id, ingredients, image_url, image_prompt, love_card_id, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      user.userId,
      d.name,
      d.description,
      d.baseId,
      JSON.stringify(d.ingredients),
      d.imageUrl,
      d.imagePrompt,
      d.loveCardId ?? null,
      d.status
    )
    .run()

  await invalidateCocktailCache(c.env.CACHE)
  const createdId = Number(res.meta.last_row_id)
  return ok(c, { id: createdId, ...d, userId: user.userId }, '创作成功')
})

// PUT /api/cocktail/creations/:id/status (Quick publish / hide toggle)
cocktail.put('/creations/:id/status', requirePermission('cocktail:creation:edit'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的创作 ID', 400)

  const existing = await c.env.DB.prepare('SELECT user_id FROM cocktail_creation WHERE id = ?')
    .bind(id)
    .first<{ user_id: number }>()
  if (!existing) return fail(c, '创作不存在', 404)
  if (existing.user_id !== user.userId && !isAdmin(user)) {
    return fail(c, '无权修改他人的鸡尾酒创作', 403, 403)
  }

  const body = (await c.req.json().catch(() => ({}))) as { status?: number }
  const status = Number(body.status) === 1 ? 1 : 0
  await c.env.DB.prepare(`UPDATE cocktail_creation SET status = ?, update_time = datetime('now') WHERE id = ?`)
    .bind(status, id)
    .run()
  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, { status }, status === 1 ? '特调已上架公开' : '特调已下架隐藏')
})

// PUT /api/cocktail/creations/:id (Ownership check prevents IDOR)
cocktail.put('/creations/:id', requirePermission('cocktail:creation:edit'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的创作 ID', 400)

  const existing = await c.env.DB.prepare('SELECT user_id FROM cocktail_creation WHERE id = ?')
    .bind(id)
    .first<{ user_id: number }>()
  if (!existing) return fail(c, '创作不存在', 404)
  if (existing.user_id !== user.userId && !isAdmin(user)) {
    return fail(c, '无权修改他人的鸡尾酒创作', 403, 403)
  }

  const body = await c.req.json().catch(() => null)
  const parsed = creationSchema.partial().safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const hasLoveCardId = Object.prototype.hasOwnProperty.call(body ?? {}, 'loveCardId')
  await c.env.DB.prepare(
    `UPDATE cocktail_creation
     SET name = COALESCE(?, name),
         description = COALESCE(?, description),
         base_id = COALESCE(?, base_id),
         ingredients = COALESCE(?, ingredients),
         image_url = COALESCE(?, image_url),
         image_prompt = COALESCE(?, image_prompt),
         love_card_id = CASE WHEN ? = 1 THEN ? ELSE love_card_id END,
         status = COALESCE(?, status),
         update_time = datetime('now')
     WHERE id = ?`
  )
    .bind(
      d.name ?? null,
      d.description ?? null,
      d.baseId ?? null,
      d.ingredients ? JSON.stringify(d.ingredients) : null,
      d.imageUrl ?? null,
      d.imagePrompt ?? null,
      hasLoveCardId ? 1 : 0,
      d.loveCardId ?? null,
      d.status ?? null,
      id
    )
    .run()

  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, null, '更新成功')
})

// DELETE /api/cocktail/creations/:id (Ownership check prevents IDOR)
cocktail.delete('/creations/:id', requirePermission('cocktail:creation:delete'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的创作 ID', 400)

  const existing = await c.env.DB.prepare('SELECT user_id FROM cocktail_creation WHERE id = ?')
    .bind(id)
    .first<{ user_id: number }>()
  if (!existing) return fail(c, '创作不存在', 404)
  if (existing.user_id !== user.userId && !isAdmin(user)) {
    return fail(c, '无权删除他人的鸡尾酒创作', 403, 403)
  }

  await c.env.DB.prepare('DELETE FROM cocktail_creation WHERE id = ?').bind(id).run()
  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, null, '删除成功')
})

// POST /api/cocktail/creations/:id/like
cocktail.post('/creations/:id/like', async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的创作 ID', 400)

  const res = await c.env.DB.prepare('UPDATE cocktail_creation SET like_count = like_count + 1 WHERE id = ?')
    .bind(id)
    .run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '创作不存在', 404)

  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, null, '点赞成功')
})

// POST /api/cocktail/generate-image (Stateless AI generation -> saves directly to R2)
cocktail.post('/generate-image', requirePermission('cocktail:creation:add'), async (c) => {
  const user = c.get('user')!
  const body = (await c.req.json().catch(() => ({}))) as Partial<CocktailCreation>
  try {
    const result = await generateCocktailArtwork(c.env, user.userId, body)
    return ok(c, result, 'AI 图片生成成功并已保存至 R2')
  } catch (err) {
    return fail(c, err instanceof Error ? err.message : 'AI 图片生成失败', 500)
  }
})

export default cocktail
