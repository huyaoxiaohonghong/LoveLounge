import { Hono } from 'hono'
import { z } from 'zod'
import type { SysConfig } from '@lovelounge/shared'
import type { AppEnv } from '../types/env'
import { mapDictData, mapDictType, mapSysConfig, mapSysLog, parsePagination } from '../lib/db'
import { buildPageResult, fail, ok } from '../lib/response'
import { CACHE_KEYS, kvDelete, kvGetJson, kvSetJson } from '../lib/cache'
import { authMiddleware, requirePermission } from '../middleware/auth'

const system = new Hono<AppEnv>()
system.use('*', authMiddleware)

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

// PUT /api/system/configs (Batch upsert)
system.put('/configs', requirePermission('system:config:edit'), async (c) => {
  const body = (await c.req.json().catch(() => null)) as
    | Array<{ configKey: string; configValue: string; description?: string }>
    | Record<string, string>
    | null

  if (!body) return fail(c, '配置参数不能为空', 400)

  const entries: Array<{ key: string; value: string; description?: string }> = Array.isArray(body)
    ? body.map((item) => ({
        key: item.configKey,
        value: String(item.configValue ?? ''),
        description: item.description
      }))
    : Object.entries(body).map(([key, value]) => ({ key, value: String(value ?? '') }))

  if (entries.length === 0) return fail(c, '无待更新配置', 400)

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

  await kvDelete(c.env.CACHE, CACHE_KEYS.sysConfigs, CACHE_KEYS.portalData)
  return ok(c, null, '系统配置保存成功')
})

// PUT /api/system/configs/:key
system.put('/configs/:key', requirePermission('system:config:edit'), async (c) => {
  const key = c.req.param('key')
  const body = (await c.req.json().catch(() => ({}))) as { configValue?: string; description?: string }

  await c.env.DB.prepare(
    `INSERT INTO sys_config (config_key, config_value, description, update_time)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(config_key) DO UPDATE SET
       config_value = excluded.config_value,
       description = COALESCE(excluded.description, sys_config.description),
       update_time = datetime('now')`
  )
    .bind(key, String(body.configValue ?? ''), body.description ?? null)
    .run()

  await kvDelete(c.env.CACHE, CACHE_KEYS.sysConfigs, CACHE_KEYS.portalData)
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
  const id = Number(c.req.param('id'))
  const body = (await c.req.json().catch(() => ({}))) as Partial<z.infer<typeof dictTypeSchema>>
  await c.env.DB.prepare(
    `UPDATE sys_dict_type
     SET name = COALESCE(?, name),
         description = COALESCE(?, description),
         status = COALESCE(?, status)
     WHERE id = ?`
  )
    .bind(body.name ?? null, body.description ?? null, body.status ?? null, id)
    .run()
  return ok(c, null, '更新成功')
})

system.delete('/dict/types/:id', requirePermission('system:dict:edit'), async (c) => {
  const id = Number(c.req.param('id'))
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM sys_dict_data WHERE dict_type_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM sys_dict_type WHERE id = ?').bind(id)
  ])
  return ok(c, null, '删除成功')
})

system.get('/dict/data', requirePermission('system:dict:list'), async (c) => {
  const typeId = Number(c.req.query('dictTypeId'))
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
  const id = Number(c.req.param('id'))
  const body = (await c.req.json().catch(() => ({}))) as Partial<z.infer<typeof dictDataSchema>>
  await c.env.DB.prepare(
    `UPDATE sys_dict_data
     SET label = COALESCE(?, label),
         value = COALESCE(?, value),
         sort = COALESCE(?, sort),
         status = COALESCE(?, status)
     WHERE id = ?`
  )
    .bind(body.label ?? null, body.value ?? null, body.sort ?? null, body.status ?? null, id)
    .run()
  return ok(c, null, '更新成功')
})

system.delete('/dict/data/:id', requirePermission('system:dict:edit'), async (c) => {
  const id = Number(c.req.param('id'))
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
    where.push('username LIKE ?')
    params.push(`%${query.username}%`)
  }
  if (query.status !== undefined && query.status !== '') {
    where.push('status = ?')
    params.push(Number(query.status))
  }
  if (query.startDate) {
    where.push('create_time >= ?')
    params.push(query.startDate)
  }
  if (query.endDate) {
    where.push('create_time <= ?')
    params.push(`${query.endDate} 23:59:59`)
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
  await c.env.DB.prepare('DELETE FROM sys_log').run()
  return ok(c, null, '操作日志已清空')
})

export default system
