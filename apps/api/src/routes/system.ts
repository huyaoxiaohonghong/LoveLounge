import { Hono } from 'hono'
import { z } from 'zod'
import type { AdminDashboardOverview, SysConfig } from '@lovelounge/shared'
import type { AppEnv } from '../types/env'
import { formatFileSize } from '../lib/crypto'
import {
  escapeLike,
  mapDictData,
  mapDictType,
  mapSysConfig,
  mapSysLog,
  parsePagination,
  parsePositiveId
} from '../lib/db'
import { buildPageResult, fail, ok } from '../lib/response'
import { CACHE_KEYS, kvDelete, kvGetJson, kvSetJson } from '../lib/cache'
import { authMiddleware, isAdmin, requirePermission } from '../middleware/auth'
import {
  getShanghaiRollingDays,
  shanghaiDateEndToUtc,
  shanghaiDateStartToUtc
} from '../lib/time'

const system = new Hono<AppEnv>()
system.use('*', authMiddleware)

// ==================== Dashboard Operational Overview ====================

// GET /api/system/overview
system.get('/overview', async (c) => {
  const user = c.get('user')!
  const admin = isAdmin(user)

  if (admin) {
    const cached = await kvGetJson<AdminDashboardOverview>(c.env.CACHE, CACHE_KEYS.dashboardOverview)
    if (cached) return ok(c, cached)
  }

  const cardWhere = admin ? '' : 'WHERE user_id = ?'
  const cocktailWhere = admin ? '' : 'WHERE user_id = ?'
  const fileWhere = admin ? 'WHERE deleted = 0' : 'WHERE deleted = 0 AND user_id = ?'
  const aiWhere = admin ? '' : 'WHERE user_id = ?'
  const bindUser = (stmt: D1PreparedStatement) => (admin ? stmt : stmt.bind(user.userId))

  // Build rolling last-7-days Asia/Shanghai (UTC+8) date keys
  const dayKeys = getShanghaiRollingDays(7)
  const sinceDate = shanghaiDateStartToUtc(dayKeys[0])

  const [
    cardRow,
    cocktailRow,
    userRow,
    fileRow,
    aiRow,
    cardTrendRows,
    cocktailTrendRows,
    logTrendRows,
    baseDistRows
  ] = await Promise.all([
    bindUser(
      c.env.DB.prepare(
        `SELECT
           COUNT(*) as total,
           SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as published,
           SUM(CASE WHEN status = 2 THEN 1 ELSE 0 END) as pending,
           SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as hidden,
           SUM(CASE WHEN source = 'public' THEN 1 ELSE 0 END) as public_submitted,
           COALESCE(SUM(like_count), 0) as likes,
           COALESCE(SUM(view_count), 0) as views
         FROM love_card ${cardWhere}`
      )
    ).first<Record<string, number>>(),
    bindUser(
      c.env.DB.prepare(
        `SELECT
           COUNT(*) as total,
           SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as published,
           SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as hidden,
           COALESCE(SUM(like_count), 0) as likes,
           COALESCE(SUM(view_count), 0) as views
         FROM cocktail_creation ${cocktailWhere}`
      )
    ).first<Record<string, number>>(),
    admin
      ? c.env.DB.prepare(
          `SELECT COUNT(*) as total, SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as active
           FROM sys_user WHERE deleted = 0`
        ).first<Record<string, number>>()
      : Promise.resolve({ total: 1, active: 1 }),
    bindUser(
      c.env.DB.prepare(
        `SELECT COUNT(*) as total_files, COALESCE(SUM(size), 0) as total_size
         FROM cms_file ${fileWhere}`
      )
    ).first<Record<string, number>>(),
    bindUser(
      c.env.DB.prepare(
        `SELECT COUNT(*) as total, SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as success
         FROM ai_generation_log ${aiWhere}`
      )
    ).first<Record<string, number>>(),
    c.env.DB.prepare(
      `SELECT substr(datetime(create_time, '+8 hours'), 1, 10) as day, COUNT(*) as cnt
       FROM love_card
       WHERE create_time >= ? ${admin ? '' : 'AND user_id = ?'}
       GROUP BY day`
    )
      .bind(...(admin ? [sinceDate] : [sinceDate, user.userId]))
      .all<{ day: string; cnt: number }>(),
    c.env.DB.prepare(
      `SELECT substr(datetime(create_time, '+8 hours'), 1, 10) as day, COUNT(*) as cnt
       FROM cocktail_creation
       WHERE create_time >= ? ${admin ? '' : 'AND user_id = ?'}
       GROUP BY day`
    )
      .bind(...(admin ? [sinceDate] : [sinceDate, user.userId]))
      .all<{ day: string; cnt: number }>(),
    c.env.DB.prepare(
      `SELECT substr(datetime(create_time, '+8 hours'), 1, 10) as day, COUNT(*) as cnt
       FROM sys_log
       WHERE create_time >= ? ${admin ? '' : 'AND user_id = ?'}
       GROUP BY day`
    )
      .bind(...(admin ? [sinceDate] : [sinceDate, user.userId]))
      .all<{ day: string; cnt: number }>(),
    c.env.DB.prepare(
      `SELECT b.id, b.name, b.color, COUNT(cc.id) as cnt
       FROM cocktail_base b
       LEFT JOIN cocktail_creation cc ON cc.base_id = b.id ${admin ? '' : 'AND cc.user_id = ?'}
       WHERE b.status = 1
       GROUP BY b.id
       ORDER BY cnt DESC, b.sort ASC`
    )
      .bind(...(admin ? [] : [user.userId]))
      .all<{ id: number; name: string; color: string; cnt: number }>()
  ])

  const cardDayMap = new Map(cardTrendRows.results.map((r) => [r.day, Number(r.cnt)]))
  const cocktailDayMap = new Map(cocktailTrendRows.results.map((r) => [r.day, Number(r.cnt)]))
  const logDayMap = new Map(logTrendRows.results.map((r) => [r.day, Number(r.cnt)]))

  const trend = dayKeys.map((date) => ({
    date,
    loveCards: cardDayMap.get(date) ?? 0,
    cocktails: cocktailDayMap.get(date) ?? 0,
    operations: logDayMap.get(date) ?? 0
  }))

  const baseDistribution = baseDistRows.results.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    color: String(r.color || '#E6B87D'),
    count: Number(r.cnt ?? 0)
  }))

  const totalSize = Number(fileRow?.total_size ?? 0)
  const overview: AdminDashboardOverview = {
    loveCards: {
      total: Number(cardRow?.total ?? 0),
      published: Number(cardRow?.published ?? 0),
      pending: Number(cardRow?.pending ?? 0),
      hidden: Number(cardRow?.hidden ?? 0),
      publicSubmitted: Number(cardRow?.public_submitted ?? 0)
    },
    cocktails: {
      total: Number(cocktailRow?.total ?? 0),
      published: Number(cocktailRow?.published ?? 0),
      hidden: Number(cocktailRow?.hidden ?? 0)
    },
    engagement: {
      totalLikes: Number(cardRow?.likes ?? 0) + Number(cocktailRow?.likes ?? 0),
      totalViews: Number(cardRow?.views ?? 0) + Number(cocktailRow?.views ?? 0)
    },
    users: {
      total: Number(userRow?.total ?? 0),
      active: Number(userRow?.active ?? 0)
    },
    storage: {
      totalFiles: Number(fileRow?.total_files ?? 0),
      totalSize,
      totalSizeFormatted: formatFileSize(totalSize)
    },
    ai: {
      totalGenerations: Number(aiRow?.total ?? 0),
      successGenerations: Number(aiRow?.success ?? 0)
    },
    trend,
    baseDistribution
  }

  if (admin) {
    await kvSetJson(c.env.CACHE, CACHE_KEYS.dashboardOverview, overview, 60)
  }
  return ok(c, overview)
})

// ==================== System Configs ====================

// GET /api/system/configs (Cached in Workers KV)
system.get('/configs', requirePermission('system:config:query'), async (c) => {
  const cached = await kvGetJson<SysConfig[]>(c.env.CACHE, CACHE_KEYS.sysConfigs)
  if (cached) return ok(c, cached)

  const res = await c.env.DB.prepare('SELECT * FROM sys_config ORDER BY id ASC').all<
    Record<string, unknown>
  >()
  const list = res.results.map(mapSysConfig)
  await kvSetJson(c.env.CACHE, CACHE_KEYS.sysConfigs, list, 600)
  return ok(c, list)
})

const CONFIG_KEY_PATTERN = /^[a-zA-Z0-9_.-]{2,64}$/
const MAX_CONFIG_BATCH_SIZE = 50
const MAX_CONFIG_VALUE_LENGTH = 2000
const MAX_CONFIG_DESC_LENGTH = 255

// PUT /api/system/configs (Batch upsert)
system.put('/configs', requirePermission('system:config:edit'), async (c) => {
  const body = (await c.req.json().catch(() => null)) as
    | Array<{ configKey: string; configValue: string; description?: string }>
    | Record<string, string>
    | null

  if (!body || typeof body !== 'object') return fail(c, '配置参数不能为空', 400)

  const entries: Array<{ key: string; value: string; description?: string }> = Array.isArray(body)
    ? body.map((item) => ({
        key: String(item?.configKey ?? '').trim(),
        value: String(item?.configValue ?? ''),
        description: item?.description !== undefined ? String(item.description) : undefined
      }))
    : Object.entries(body).map(([key, value]) => ({ key: key.trim(), value: String(value ?? '') }))

  if (entries.length === 0) return fail(c, '无待更新配置', 400)
  if (entries.length > MAX_CONFIG_BATCH_SIZE) {
    return fail(c, `单次最多批量更新 ${MAX_CONFIG_BATCH_SIZE} 项配置`, 400)
  }
  for (const item of entries) {
    if (!CONFIG_KEY_PATTERN.test(item.key)) {
      return fail(c, `配置键名格式不合法: ${item.key.slice(0, 32)}`, 400)
    }
    if (item.value.length > MAX_CONFIG_VALUE_LENGTH) {
      return fail(c, `配置 ${item.key} 的值不能超过 ${MAX_CONFIG_VALUE_LENGTH} 字符`, 400)
    }
    if (item.description && item.description.length > MAX_CONFIG_DESC_LENGTH) {
      return fail(c, `配置 ${item.key} 的描述不能超过 ${MAX_CONFIG_DESC_LENGTH} 字符`, 400)
    }
  }

  await c.env.DB.batch(
    entries.map((item) =>
      c.env.DB.prepare(
        `INSERT INTO sys_config (config_key, config_value, description, update_time)
         VALUES (?, ?, ?, datetime('now'))
         ON CONFLICT(config_key) DO UPDATE SET
           config_value = excluded.config_value,
           description = COALESCE(excluded.description, sys_config.description),
           update_time = datetime('now')`
      ).bind(item.key, item.value, item.description ?? null)
    )
  )

  await kvDelete(c.env.CACHE, CACHE_KEYS.sysConfigs, CACHE_KEYS.portalData, CACHE_KEYS.dashboardOverview)
  return ok(c, null, '系统配置保存成功')
})

// PUT /api/system/configs/:key
system.put('/configs/:key', requirePermission('system:config:edit'), async (c) => {
  const key = c.req.param('key').trim()
  if (!CONFIG_KEY_PATTERN.test(key)) {
    return fail(c, '配置键名格式不合法', 400)
  }
  const body = (await c.req.json().catch(() => ({}))) as { configValue?: string; description?: string }
  const val = String(body.configValue ?? '')
  if (val.length > MAX_CONFIG_VALUE_LENGTH) {
    return fail(c, `配置值不能超过 ${MAX_CONFIG_VALUE_LENGTH} 字符`, 400)
  }
  if (body.description && String(body.description).length > MAX_CONFIG_DESC_LENGTH) {
    return fail(c, `配置描述不能超过 ${MAX_CONFIG_DESC_LENGTH} 字符`, 400)
  }

  await c.env.DB.prepare(
    `INSERT INTO sys_config (config_key, config_value, description, update_time)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(config_key) DO UPDATE SET
       config_value = excluded.config_value,
       description = COALESCE(excluded.description, sys_config.description),
       update_time = datetime('now')`
  )
    .bind(key, val, body.description ?? null)
    .run()

  await kvDelete(c.env.CACHE, CACHE_KEYS.sysConfigs, CACHE_KEYS.portalData, CACHE_KEYS.dashboardOverview)
  return ok(c, null, `配置 ${key} 已更新`)
})

// ==================== Dictionaries ====================

const dictTypeSchema = z.object({
  name: z.string().min(1, '请输入字典名称').max(50),
  code: z.string().min(1, '请输入字典编码').max(50),
  description: z.string().max(255).optional().default(''),
  status: z.number().int().min(0).max(1).optional().default(1)
})

const dictDataSchema = z.object({
  dictTypeId: z.number().int().positive(),
  label: z.string().min(1, '请输入标签').max(100),
  value: z.string().min(1, '请输入值').max(100),
  sort: z.number().int().optional().default(0),
  status: z.number().int().min(0).max(1).optional().default(1)
})

system.get('/dict/types', requirePermission('system:dict:list'), async (c) => {
  const res = await c.env.DB.prepare('SELECT * FROM sys_dict_type ORDER BY id ASC').all<
    Record<string, unknown>
  >()
  return ok(c, res.results.map(mapDictType))
})

system.post('/dict/types', requirePermission('system:dict:edit'), async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = dictTypeSchema.safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const exists = await c.env.DB.prepare('SELECT id FROM sys_dict_type WHERE code = ?').bind(d.code).first()
  if (exists) return fail(c, '字典编码已存在', 400)

  const res = await c.env.DB.prepare(
    'INSERT INTO sys_dict_type (name, code, description, status) VALUES (?, ?, ?, ?)'
  )
    .bind(d.name, d.code, d.description, d.status)
    .run()
  return ok(c, { id: Number(res.meta.last_row_id) }, '创建成功')
})

system.put('/dict/types/:id', requirePermission('system:dict:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的字典类型 ID', 400)
  const body = await c.req.json().catch(() => null)
  const parsed = dictTypeSchema.partial().safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `UPDATE sys_dict_type
     SET name = COALESCE(?, name),
         description = COALESCE(?, description),
         status = COALESCE(?, status)
     WHERE id = ?`
  )
    .bind(d.name ?? null, d.description ?? null, d.status ?? null, id)
    .run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '字典类型不存在', 404)
  return ok(c, null, '更新成功')
})

system.delete('/dict/types/:id', requirePermission('system:dict:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的字典类型 ID', 400)
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM sys_dict_data WHERE dict_type_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM sys_dict_type WHERE id = ?').bind(id)
  ])
  return ok(c, null, '删除成功')
})

system.get('/dict/data', requirePermission('system:dict:list'), async (c) => {
  const rawTypeId = c.req.query('dictTypeId')
  const typeId = rawTypeId ? parsePositiveId(rawTypeId) : null
  const code = c.req.query('code')

  if (code) {
    const res = await c.env.DB.prepare(
      `SELECT d.* FROM sys_dict_data d
       INNER JOIN sys_dict_type t ON t.id = d.dict_type_id
       WHERE t.code = ?
       ORDER BY d.sort ASC, d.id ASC`
    )
      .bind(code)
      .all<Record<string, unknown>>()
    return ok(c, res.results.map(mapDictData))
  }

  if (!typeId) return ok(c, [])
  const res = await c.env.DB.prepare(
    'SELECT * FROM sys_dict_data WHERE dict_type_id = ? ORDER BY sort ASC, id ASC'
  )
    .bind(typeId)
    .all<Record<string, unknown>>()
  return ok(c, res.results.map(mapDictData))
})

system.post('/dict/data', requirePermission('system:dict:edit'), async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = dictDataSchema.safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    'INSERT INTO sys_dict_data (dict_type_id, label, value, sort, status) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(d.dictTypeId, d.label, d.value, d.sort, d.status)
    .run()
  return ok(c, { id: Number(res.meta.last_row_id) }, '创建成功')
})

system.put('/dict/data/:id', requirePermission('system:dict:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的字典项 ID', 400)
  const body = await c.req.json().catch(() => null)
  const parsed = dictDataSchema.partial().safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `UPDATE sys_dict_data
     SET label = COALESCE(?, label),
         value = COALESCE(?, value),
         sort = COALESCE(?, sort),
         status = COALESCE(?, status)
     WHERE id = ?`
  )
    .bind(d.label ?? null, d.value ?? null, d.sort ?? null, d.status ?? null, id)
    .run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '字典项不存在', 404)
  return ok(c, null, '更新成功')
})

system.delete('/dict/data/:id', requirePermission('system:dict:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的字典项 ID', 400)
  await c.env.DB.prepare('DELETE FROM sys_dict_data WHERE id = ?').bind(id).run()
  return ok(c, null, '删除成功')
})

// ==================== Operation Logs ====================

system.get('/logs', requirePermission('system:log:list'), async (c) => {
  const query = c.req.query()
  const { current, size, offset } = parsePagination(query)

  const where: string[] = []
  const params: unknown[] = []

  if (query.username) {
    where.push("username LIKE ? ESCAPE '\\'")
    params.push(`%${escapeLike(query.username)}%`)
  }
  if (query.status !== undefined && query.status !== '') {
    where.push('status = ?')
    params.push(Number(query.status))
  }
  if (query.startDate) {
    where.push('create_time >= ?')
    params.push(shanghaiDateStartToUtc(query.startDate))
  }
  if (query.endDate) {
    where.push('create_time <= ?')
    params.push(shanghaiDateEndToUtc(query.endDate))
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''
  const countRow = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM sys_log ${whereSql}`)
    .bind(...params)
    .first<{ total: number }>()

  const res = await c.env.DB.prepare(
    `SELECT * FROM sys_log ${whereSql} ORDER BY create_time DESC, id DESC LIMIT ? OFFSET ?`
  )
    .bind(...params, size, offset)
    .all<Record<string, unknown>>()

  return ok(c, buildPageResult(current, size, Number(countRow?.total ?? 0), res.results.map(mapSysLog)))
})

system.delete('/logs/clean', requirePermission('system:config:edit'), async (c) => {
  if (!isAdmin(c.get('user'))) {
    return fail(c, '仅超级管理员可清空安全审计日志', 403, 403)
  }
  await c.env.DB.prepare('DELETE FROM sys_log').run()
  await kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview)
  return ok(c, null, '操作日志已清空')
})

export default system
