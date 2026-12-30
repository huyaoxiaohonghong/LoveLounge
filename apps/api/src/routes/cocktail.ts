import { Hono } from 'hono'
import { z } from 'zod'
import type { CocktailBase, CocktailCreation, CocktailIngredient } from '@lovelounge/shared'
import type { AppEnv, AuthContextUser } from '../types/env'
import { redactSecrets } from '../lib/crypto'
import {
  escapeLike,
  mapCocktailBase,
  mapCocktailCreation,
  mapCocktailIngredient,
  parsePagination,
  parsePositiveId
} from '../lib/db'
import { buildPageResult, fail, ok } from '../lib/response'
import {
  CACHE_KEYS,
  checkAndBumpUserAiLimit,
  invalidateCocktailCache,
  kvGetJson,
  kvPutWithTtl,
  kvSetJson
} from '../lib/cache'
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
  imageUrl: z
    .string()
    .max(1000)
    .refine(
      (v) => !v || v.startsWith('/api/r2/') || /^https:\/\//i.test(v),
      '图片地址仅支持站内媒体库路径或 HTTPS 链接'
    )
    .optional()
    .default(''),
  imagePrompt: z.string().max(2000).optional().default(''),
  loveCardId: z.number().int().positive('关联卡片 ID 无效').nullable().optional(),
  status: z.number().int().min(0).max(1).optional().default(1)
})

async function validatePairedLoveCard(
  db: D1Database,
  user: AuthContextUser,
  loveCardId: number | null | undefined
): Promise<{ status: 400 | 403; message: string } | null> {
  if (loveCardId == null) return null
  const card = await db
    .prepare('SELECT id, user_id, status FROM love_card WHERE id = ?')
    .bind(loveCardId)
    .first<{ id: number; user_id: number; status: number }>()
  if (!card) {
    return { status: 400, message: '关联的恋爱卡片不存在' }
  }
  if (Number(card.status) !== 1 && Number(card.user_id) !== user.userId && !isAdmin(user)) {
    return { status: 403, message: '无权关联他人未公开的恋爱卡片' }
  }
  return null
}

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

const baseSchema = z.object({
  name: z.string().trim().min(1, '请输入基酒名称').max(50),
  nameEn: z.string().trim().max(60).optional().default(''),
  type: z.string().trim().min(1, '请输入基酒类型编码').max(30),
  description: z.string().trim().max(300).optional().default(''),
  icon: z.string().trim().max(50).optional().default(''),
  color: z.string().trim().max(30).optional().default('#E6B87D'),
  alcoholContent: z.number().min(0).max(96).optional().default(40),
  sort: z.number().int().optional().default(0),
  status: z.number().int().min(0).max(1).optional().default(1)
})

const ingredientSchema = z.object({
  name: z.string().trim().min(1, '请输入配料名称').max(50),
  nameEn: z.string().trim().max(60).optional().default(''),
  type: z.string().trim().min(1, '请选择配料分类').max(30),
  description: z.string().trim().max(300).optional().default(''),
  color: z.string().trim().max(30).optional().default('#FFFFFF'),
  icon: z.string().trim().max(50).optional().default(''),
  sort: z.number().int().optional().default(0),
  status: z.number().int().min(0).max(1).optional().default(1)
})

// GET /api/cocktail/bases
cocktail.get('/bases', async (c) => {
  const user = c.get('user')
  if (c.req.query('includeAll') === '1' && isAdmin(user)) {
    const res = await c.env.DB.prepare(
      'SELECT * FROM cocktail_base ORDER BY sort ASC, id ASC'
    ).all<Record<string, unknown>>()
    return ok(c, res.results.map(mapCocktailBase))
  }
  return ok(c, await getBasesCached(c.env))
})

// POST /api/cocktail/bases
cocktail.post('/bases', requirePermission('cocktail:creation:edit'), async (c) => {
  if (!isAdmin(c.get('user'))) {
    return fail(c, '仅管理员可管理基酒与配料目录', 403, 403)
  }
  const body = await c.req.json().catch(() => null)
  const parsed = baseSchema.safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `INSERT INTO cocktail_base (name, name_en, type, description, icon, color, alcohol_content, sort, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(d.name, d.nameEn, d.type, d.description, d.icon, d.color, d.alcoholContent, d.sort, d.status)
    .run()
  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, { id: Number(res.meta.last_row_id) }, '新增基酒成功')
})

// PUT /api/cocktail/bases/:id
cocktail.put('/bases/:id', requirePermission('cocktail:creation:edit'), async (c) => {
  if (!isAdmin(c.get('user'))) {
    return fail(c, '仅管理员可管理基酒与配料目录', 403, 403)
  }
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的基酒 ID', 400)

  const body = await c.req.json().catch(() => null)
  const parsed = baseSchema.partial().safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `UPDATE cocktail_base
     SET name = COALESCE(?, name),
         name_en = COALESCE(?, name_en),
         type = COALESCE(?, type),
         description = COALESCE(?, description),
         icon = COALESCE(?, icon),
         color = COALESCE(?, color),
         alcohol_content = COALESCE(?, alcohol_content),
         sort = COALESCE(?, sort),
         status = COALESCE(?, status)
     WHERE id = ?`
  )
    .bind(
      d.name ?? null,
      d.nameEn ?? null,
      d.type ?? null,
      d.description ?? null,
      d.icon ?? null,
      d.color ?? null,
      d.alcoholContent ?? null,
      d.sort ?? null,
      d.status ?? null,
      id
    )
    .run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '基酒不存在', 404)

  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, null, '更新基酒成功')
})

// DELETE /api/cocktail/bases/:id
cocktail.delete('/bases/:id', requirePermission('cocktail:creation:delete'), async (c) => {
  if (!isAdmin(c.get('user'))) {
    return fail(c, '仅管理员可管理基酒与配料目录', 403, 403)
  }
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的基酒 ID', 400)

  const used = await c.env.DB.prepare('SELECT COUNT(*) as cnt FROM cocktail_creation WHERE base_id = ?')
    .bind(id)
    .first<{ cnt: number }>()
  if (Number(used?.cnt ?? 0) > 0) {
    return fail(c, `该基酒已被 ${used?.cnt} 款特调引用，请先调整配方或将其设为停用`, 400)
  }

  const res = await c.env.DB.prepare('DELETE FROM cocktail_base WHERE id = ?').bind(id).run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '基酒不存在', 404)

  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, null, '删除基酒成功')
})

// GET /api/cocktail/ingredients
cocktail.get('/ingredients', async (c) => {
  const user = c.get('user')
  if (c.req.query('includeAll') === '1' && isAdmin(user)) {
    const res = await c.env.DB.prepare(
      'SELECT * FROM cocktail_ingredient ORDER BY sort ASC, id ASC'
    ).all<Record<string, unknown>>()
    return ok(c, res.results.map(mapCocktailIngredient))
  }
  return ok(c, await getIngredientsCached(c.env))
})

// POST /api/cocktail/ingredients
cocktail.post('/ingredients', requirePermission('cocktail:creation:edit'), async (c) => {
  if (!isAdmin(c.get('user'))) {
    return fail(c, '仅管理员可管理基酒与配料目录', 403, 403)
  }
  const body = await c.req.json().catch(() => null)
  const parsed = ingredientSchema.safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `INSERT INTO cocktail_ingredient (name, name_en, type, description, color, icon, sort, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(d.name, d.nameEn, d.type, d.description, d.color, d.icon, d.sort, d.status)
    .run()
  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, { id: Number(res.meta.last_row_id) }, '新增配料成功')
})

// PUT /api/cocktail/ingredients/:id
cocktail.put('/ingredients/:id', requirePermission('cocktail:creation:edit'), async (c) => {
  if (!isAdmin(c.get('user'))) {
    return fail(c, '仅管理员可管理基酒与配料目录', 403, 403)
  }
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的配料 ID', 400)

  const body = await c.req.json().catch(() => null)
  const parsed = ingredientSchema.partial().safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `UPDATE cocktail_ingredient
     SET name = COALESCE(?, name),
         name_en = COALESCE(?, name_en),
         type = COALESCE(?, type),
         description = COALESCE(?, description),
         color = COALESCE(?, color),
         icon = COALESCE(?, icon),
         sort = COALESCE(?, sort),
         status = COALESCE(?, status)
     WHERE id = ?`
  )
    .bind(
      d.name ?? null,
      d.nameEn ?? null,
      d.type ?? null,
      d.description ?? null,
      d.color ?? null,
      d.icon ?? null,
      d.sort ?? null,
      d.status ?? null,
      id
    )
    .run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '配料不存在', 404)

  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, null, '更新配料成功')
})

// DELETE /api/cocktail/ingredients/:id
cocktail.delete('/ingredients/:id', requirePermission('cocktail:creation:delete'), async (c) => {
  if (!isAdmin(c.get('user'))) {
    return fail(c, '仅管理员可管理基酒与配料目录', 403, 403)
  }
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的配料 ID', 400)

  const creations = await c.env.DB.prepare('SELECT ingredients FROM cocktail_creation').all<{
    ingredients: string
  }>()
  const usedCount = creations.results.filter((r) => {
    try {
      const list = JSON.parse(r.ingredients || '[]') as Array<{ id?: unknown; ingredientId?: unknown }>
      return Array.isArray(list) && list.some((it) => Number(it.id ?? it.ingredientId) === id)
    } catch {
      return false
    }
  }).length
  if (usedCount > 0) {
    return fail(c, `该配料已被 ${usedCount} 款特调引用，请先调整配方或将其设为停用`, 400)
  }

  const res = await c.env.DB.prepare('DELETE FROM cocktail_ingredient WHERE id = ?').bind(id).run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '配料不存在', 404)

  await invalidateCocktailCache(c.env.CACHE)
  return ok(c, null, '删除配料成功')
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

  const baseMap = new Map(bases.map((b) => [b.id, b]))
  const list = res.results.map((row) => {
    const item = mapCocktailCreation(row)
    const base = baseMap.get(item.baseId)
    if (base) {
      item.baseName = base.name
      item.baseNameEn = base.nameEn
      item.baseColor = base.color
      item.alcoholContent = base.alcoholContent
    }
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
    const pat = `%${escapeLike(query.name)}%`
    where.push("(cc.name LIKE ? ESCAPE '\\' OR cc.description LIKE ? ESCAPE '\\')")
    params.push(pat, pat)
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
  const cardErr = await validatePairedLoveCard(c.env.DB, user, d.loveCardId)
  if (cardErr) {
    return fail(c, cardErr.message, cardErr.status, cardErr.status)
  }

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
  if (hasLoveCardId && d.loveCardId != null) {
    const cardErr = await validatePairedLoveCard(c.env.DB, user, d.loveCardId)
    if (cardErr) {
      return fail(c, cardErr.message, cardErr.status, cardErr.status)
    }
  }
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
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的创作 ID', 400)

  const existing = await c.env.DB.prepare(
    'SELECT id, user_id, status FROM cocktail_creation WHERE id = ?'
  )
    .bind(id)
    .first<{ id: number; user_id: number; status: number }>()
  if (!existing) return fail(c, '创作不存在', 404)
  if (Number(existing.status) !== 1 && Number(existing.user_id) !== user.userId && !isAdmin(user)) {
    return fail(c, '无法点赞他人未公开的鸡尾酒创作', 403, 403)
  }

  const limitKey = CACHE_KEYS.userLikeLimit('cocktail', id, user.userId)
  if (await c.env.CACHE.get(limitKey)) {
    return fail(c, '刚刚已经点过赞啦，请稍后再试', 429, 429)
  }

  await c.env.DB.prepare('UPDATE cocktail_creation SET like_count = like_count + 1 WHERE id = ?')
    .bind(id)
    .run()
  await Promise.all([
    kvPutWithTtl(c.env.CACHE, limitKey, '1', 60),
    invalidateCocktailCache(c.env.CACHE)
  ])
  return ok(c, null, '点赞成功')
})

// POST /api/cocktail/generate-image (Stateless AI generation -> saves directly to R2)
cocktail.post('/generate-image', requirePermission('cocktail:creation:add'), async (c) => {
  const user = c.get('user')!
  if (!(await checkAndBumpUserAiLimit(c.env.CACHE, user.userId))) {
    return fail(c, 'AI 生成请求过于频繁，请稍后再试', 429, 429)
  }
  const body = (await c.req.json().catch(() => ({}))) as Partial<CocktailCreation>
  try {
    const result = await generateCocktailArtwork(c.env, user.userId, body)
    return ok(c, result, 'AI 图片生成成功并已保存至媒体库')
  } catch (err) {
    return fail(c, err instanceof Error ? redactSecrets(err.message) : 'AI 图片生成失败', 500)
  }
})

export default cocktail
