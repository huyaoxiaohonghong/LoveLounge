import { Hono } from 'hono'
import { z } from 'zod'
import type { SysRole } from '@lovelounge/shared'
import type { AppEnv } from '../types/env'
import { hashPassword } from '../lib/crypto'
import { escapeLike, mapRole, mapUser, parsePagination, parsePositiveId } from '../lib/db'
import { buildPageResult, fail, ok } from '../lib/response'
import { CACHE_KEYS, kvDelete, revokeAllUserSessions } from '../lib/cache'
import { authMiddleware, isAdmin, requirePermission } from '../middleware/auth'

function normalizePositiveIds(raw?: unknown[]): number[] {
  if (!Array.isArray(raw)) return []
  return Array.from(new Set(raw.map(Number).filter((n) => Number.isInteger(n) && n > 0)))
}

const users = new Hono<AppEnv>()
users.use('*', authMiddleware)

const createUserSchema = z.object({
  username: z.string().min(2).max(50),
  password: z.string().min(6).max(100),
  nickname: z.string().max(50).optional(),
  email: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  remark: z.string().max(255).optional(),
  status: z.number().int().min(0).max(1).optional(),
  roleIds: z.array(z.number().int()).optional()
})

const updateUserSchema = z.object({
  nickname: z.string().max(50).optional(),
  email: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  remark: z.string().max(255).optional(),
  status: z.number().int().min(0).max(1).optional(),
  roleIds: z.array(z.number().int()).optional()
})

// GET /api/users
users.get('/', requirePermission('system:user:list'), async (c) => {
  const query = c.req.query()
  const { current, size, offset } = parsePagination(query)

  const where: string[] = ['u.deleted = 0']
  const params: unknown[] = []

  if (query.username) {
    const pat = `%${escapeLike(query.username)}%`
    where.push("(u.username LIKE ? ESCAPE '\\' OR u.nickname LIKE ? ESCAPE '\\')")
    params.push(pat, pat)
  }
  if (query.phone) {
    where.push("u.phone LIKE ? ESCAPE '\\'")
    params.push(`%${escapeLike(query.phone)}%`)
  }
  if (query.status !== undefined && query.status !== '') {
    where.push('u.status = ?')
    params.push(Number(query.status))
  }
  if (query.roleId) {
    where.push('EXISTS (SELECT 1 FROM sys_user_role ur WHERE ur.user_id = u.id AND ur.role_id = ?)')
    params.push(Number(query.roleId))
  }

  const whereSql = `WHERE ${where.join(' AND ')}`
  const countRow = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM sys_user u ${whereSql}`)
    .bind(...params)
    .first<{ total: number }>()
  const total = Number(countRow?.total ?? 0)

  const listRes = await c.env.DB.prepare(
    `SELECT u.* FROM sys_user u ${whereSql} ORDER BY u.id DESC LIMIT ? OFFSET ?`
  )
    .bind(...params, size, offset)
    .all<Record<string, unknown>>()

  const userIds = listRes.results.map((r) => Number(r.id))
  const roleMap = new Map<number, SysRole[]>()

  if (userIds.length > 0) {
    const placeholders = userIds.map(() => '?').join(',')
    const urRes = await c.env.DB.prepare(
      `SELECT ur.user_id, r.* FROM sys_user_role ur
       INNER JOIN sys_role r ON r.id = ur.role_id
       WHERE ur.user_id IN (${placeholders}) AND r.deleted = 0`
    )
      .bind(...userIds)
      .all<Record<string, unknown>>()

    for (const row of urRes.results) {
      const uid = Number(row.user_id)
      const list = roleMap.get(uid) ?? []
      list.push(mapRole(row))
      roleMap.set(uid, list)
    }
  }

  const records = listRes.results.map((row) => mapUser(row, roleMap.get(Number(row.id)) ?? []))
  return ok(c, buildPageResult(current, size, total, records))
})

// GET /api/users/:id
users.get('/:id', requirePermission('system:user:query'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的用户 ID', 400)
  const row = await c.env.DB.prepare('SELECT * FROM sys_user WHERE id = ? AND deleted = 0')
    .bind(id)
    .first<Record<string, unknown>>()
  if (!row) return fail(c, '用户不存在', 404)

  const rolesRes = await c.env.DB.prepare(
    `SELECT r.* FROM sys_role r
     INNER JOIN sys_user_role ur ON ur.role_id = r.id
     WHERE ur.user_id = ? AND r.deleted = 0`
  )
    .bind(id)
    .all<Record<string, unknown>>()

  return ok(c, mapUser(row, rolesRes.results.map(mapRole)))
})

// POST /api/users
users.post('/', requirePermission('system:user:add'), async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = createUserSchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)
  }

  const data = parsed.data
  const normalizedRoleIds = normalizePositiveIds(data.roleIds)
  const roleIds = normalizedRoleIds.length > 0 ? normalizedRoleIds : [2]
  if (!isAdmin(c.get('user')) && roleIds.includes(1)) {
    return fail(c, '无权分配超级管理员角色', 403, 403)
  }

  const exist = await c.env.DB.prepare('SELECT id FROM sys_user WHERE username = ?')
    .bind(data.username)
    .first()
  if (exist) {
    return fail(c, '用户名已存在', 400)
  }

  const hashed = await hashPassword(data.password)
  const res = await c.env.DB.prepare(
    `INSERT INTO sys_user (username, password, nickname, email, phone, remark, status, deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0)`
  )
    .bind(
      data.username,
      hashed,
      data.nickname || data.username,
      data.email || '',
      data.phone || '',
      data.remark || '',
      data.status ?? 1
    )
    .run()

  const newUserId = Number(res.meta.last_row_id)
  await c.env.DB.batch(
    roleIds.map((rid) =>
      c.env.DB.prepare('INSERT OR IGNORE INTO sys_user_role (user_id, role_id) VALUES (?, ?)').bind(
        newUserId,
        rid
      )
    )
  )

  await kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview)
  return ok(c, { id: newUserId }, '创建用户成功')
})

const updateStatusSchema = z.object({
  status: z.union([z.literal(0), z.literal(1)])
})

// PUT /api/users/:id
users.put('/:id', requirePermission('system:user:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的用户 ID', 400)

  const body = await c.req.json().catch(() => null)
  const parsed = updateUserSchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)
  }

  const data = parsed.data
  const nextRoleIds = data.roleIds !== undefined ? normalizePositiveIds(data.roleIds) : undefined
  if (!isAdmin(c.get('user')) && (id === 1 || nextRoleIds?.includes(1))) {
    return fail(c, '无权修改超级管理员或分配超级管理员角色', 403, 403)
  }
  if (id === 1 && data.status === 0) {
    return fail(c, '不能禁用超级管理员', 400)
  }
  if (id === 1 && nextRoleIds && !nextRoleIds.includes(1)) {
    return fail(c, '不能移除超级管理员角色', 400)
  }

  const updateRes = await c.env.DB.prepare(
    `UPDATE sys_user
     SET nickname = COALESCE(?, nickname),
         email = COALESCE(?, email),
         phone = COALESCE(?, phone),
         remark = COALESCE(?, remark),
         status = COALESCE(?, status),
         update_time = datetime('now')
     WHERE id = ? AND deleted = 0`
  )
    .bind(
      data.nickname ?? null,
      data.email ?? null,
      data.phone ?? null,
      data.remark ?? null,
      data.status ?? null,
      id
    )
    .run()
  if ((updateRes.meta.changes ?? 0) === 0) {
    return fail(c, '用户不存在', 404)
  }

  if (nextRoleIds) {
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM sys_user_role WHERE user_id = ?').bind(id),
      ...nextRoleIds.map((rid) =>
        c.env.DB.prepare('INSERT OR IGNORE INTO sys_user_role (user_id, role_id) VALUES (?, ?)').bind(id, rid)
      )
    ])
  }

  const invalidates: string[] = [CACHE_KEYS.dashboardOverview]
  if (data.nickname !== undefined) {
    invalidates.push(CACHE_KEYS.galaxyCards, CACHE_KEYS.galaxyCocktails, CACHE_KEYS.portalData)
  }
  await Promise.all([
    kvDelete(c.env.CACHE, ...invalidates),
    ...(data.status === 0 || data.roleIds ? [revokeAllUserSessions(c.env.CACHE, id)] : [])
  ])

  return ok(c, null, '更新成功')
})

// DELETE /api/users/batch
users.delete('/batch', requirePermission('system:user:delete'), async (c) => {
  const rawIds = c.req.queries('ids') ?? c.req.queries('ids[]') ?? []
  let ids: number[] = rawIds.flatMap((v) => v.split(',')).map(Number).filter((n) => Number.isInteger(n) && n > 0)

  if (ids.length === 0) {
    const body = (await c.req.json().catch(() => null)) as { ids?: number[] } | number[] | null
    if (Array.isArray(body)) ids = body.map(Number)
    else if (body?.ids) ids = body.ids.map(Number)
  }

  ids = Array.from(new Set(ids.filter((id) => Number.isInteger(id) && id > 0 && id !== 1))) // Protect super admin
  if (ids.length === 0) return fail(c, '请选择有效的用户', 400)
  if (ids.length > 50) return fail(c, '单次最多批量删除 50 个用户', 400)

  const placeholders = ids.map(() => '?').join(',')
  await c.env.DB.prepare(
    `UPDATE sys_user SET deleted = 1, update_time = datetime('now') WHERE id IN (${placeholders})`
  )
    .bind(...ids)
    .run()

  await Promise.all([
    kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview),
    ...ids.map((id) => revokeAllUserSessions(c.env.CACHE, id))
  ])
  return ok(c, null, '批量删除成功')
})

// DELETE /api/users/:id
users.delete('/:id', requirePermission('system:user:delete'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的用户 ID', 400)
  if (id === 1) return fail(c, '不能删除超级管理员账号', 400)

  const res = await c.env.DB.prepare(
    `UPDATE sys_user SET deleted = 1, update_time = datetime('now') WHERE id = ? AND deleted = 0`
  )
    .bind(id)
    .run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '用户不存在', 404)

  await Promise.all([
    kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview),
    revokeAllUserSessions(c.env.CACHE, id)
  ])
  return ok(c, null, '删除成功')
})

// PUT /api/users/:id/status
users.put('/:id/status', requirePermission('system:user:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的用户 ID', 400)

  const body = await c.req.json().catch(() => null)
  const parsed = updateStatusSchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, '状态值必须为 0 或 1', 400)
  }

  const { status } = parsed.data
  if (id === 1 && status === 0) {
    return fail(c, '不能禁用超级管理员', 400)
  }

  const res = await c.env.DB.prepare(
    `UPDATE sys_user SET status = ?, update_time = datetime('now') WHERE id = ? AND deleted = 0`
  )
    .bind(status, id)
    .run()
  if ((res.meta.changes ?? 0) === 0) {
    return fail(c, '用户不存在', 404)
  }

  if (status === 0) {
    await revokeAllUserSessions(c.env.CACHE, id)
  }

  return ok(c, null, '状态更新成功')
})

// PUT /api/users/:id/password
users.put('/:id/password', requirePermission('system:user:resetPwd'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的用户 ID', 400)
  if (id === 1 && !isAdmin(c.get('user'))) {
    return fail(c, '无权重置超级管理员密码', 403, 403)
  }
  const body = (await c.req.json().catch(() => ({}))) as { password?: string }
  if (!body.password || body.password.length < 6) {
    return fail(c, '新密码长度不能少于 6 位', 400)
  }

  const hashed = await hashPassword(body.password)
  const res = await c.env.DB.prepare(
    `UPDATE sys_user SET password = ?, update_time = datetime('now') WHERE id = ? AND deleted = 0`
  )
    .bind(hashed, id)
    .run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '用户不存在', 404)
  await revokeAllUserSessions(c.env.CACHE, id)
  return ok(c, null, '密码重置成功')
})

// GET /api/users/:id/roles
users.get('/:id/roles', requirePermission('system:user:query'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的用户 ID', 400)
  const res = await c.env.DB.prepare(
    `SELECT r.* FROM sys_role r
     INNER JOIN sys_user_role ur ON ur.role_id = r.id
     WHERE ur.user_id = ? AND r.deleted = 0`
  )
    .bind(id)
    .all<Record<string, unknown>>()
  return ok(c, res.results.map(mapRole))
})

// PUT /api/users/:id/roles
users.put('/:id/roles', requirePermission('system:user:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的用户 ID', 400)

  const targetUser = await c.env.DB.prepare('SELECT id FROM sys_user WHERE id = ? AND deleted = 0')
    .bind(id)
    .first<{ id: number }>()
  if (!targetUser) return fail(c, '用户不存在', 404)

  const body = (await c.req.json().catch(() => ({}))) as { roleIds?: unknown[] }
  const roleIds = normalizePositiveIds(body.roleIds)
  if (id === 1 && !roleIds.includes(1)) {
    return fail(c, '不能移除超级管理员角色', 400)
  }
  if (!isAdmin(c.get('user')) && (id === 1 || roleIds.includes(1))) {
    return fail(c, '无权分配超级管理员角色', 403, 403)
  }

  await c.env.DB.prepare('DELETE FROM sys_user_role WHERE user_id = ?').bind(id).run()
  if (roleIds.length > 0) {
    await c.env.DB.batch(
      roleIds.map((rid) =>
        c.env.DB.prepare('INSERT OR IGNORE INTO sys_user_role (user_id, role_id) VALUES (?, ?)').bind(id, rid)
      )
    )
  }
  await revokeAllUserSessions(c.env.CACHE, id)
  return ok(c, null, '角色分配成功')
})

export default users
