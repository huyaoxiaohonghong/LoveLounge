import { Hono } from 'hono'
import { z } from 'zod'
import type { AppEnv } from '../types/env'
import { escapeLike, mapRole, parsePagination, parsePositiveId } from '../lib/db'
import { buildPageResult, fail, ok } from '../lib/response'
import { revokeAllUserSessions } from '../lib/cache'
import { authMiddleware, requirePermission } from '../middleware/auth'

const roles = new Hono<AppEnv>()
roles.use('*', authMiddleware)

async function revokeSessionsForRole(env: AppEnv['Bindings'], roleId: number): Promise<void> {
  const rows = await env.DB.prepare('SELECT user_id FROM sys_user_role WHERE role_id = ?')
    .bind(roleId)
    .all<{ user_id: number }>()
  await Promise.all(rows.results.map((r) => revokeAllUserSessions(env.CACHE, Number(r.user_id))))
}

const roleSchema = z.object({
  name: z.string().min(1, '请输入角色名称').max(50),
  code: z.string().min(1, '请输入角色编码').max(50),
  description: z.string().max(255).optional(),
  sort: z.number().int().optional(),
  status: z.number().int().min(0).max(1).optional()
})

// GET /api/roles/all
roles.get('/all', async (c) => {
  const res = await c.env.DB.prepare(
    'SELECT * FROM sys_role WHERE deleted = 0 AND status = 1 ORDER BY sort ASC, id ASC'
  ).all<Record<string, unknown>>()
  return ok(c, res.results.map(mapRole))
})

// GET /api/roles
roles.get('/', requirePermission('system:role:list'), async (c) => {
  const query = c.req.query()
  const { current, size, offset } = parsePagination(query)

  const where: string[] = ['r.deleted = 0']
  const params: unknown[] = []
  if (query.name) {
    where.push("r.name LIKE ? ESCAPE '\\'")
    params.push(`%${escapeLike(query.name)}%`)
  }
  if (query.code) {
    where.push("r.code LIKE ? ESCAPE '\\'")
    params.push(`%${escapeLike(query.code)}%`)
  }
  if (query.status !== undefined && query.status !== '') {
    where.push('r.status = ?')
    params.push(Number(query.status))
  }

  const whereSql = `WHERE ${where.join(' AND ')}`
  const countRow = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM sys_role r ${whereSql}`)
    .bind(...params)
    .first<{ total: number }>()

  const listRes = await c.env.DB.prepare(
    `SELECT r.*,
      (SELECT COUNT(*) FROM sys_user_role ur INNER JOIN sys_user u ON u.id = ur.user_id WHERE ur.role_id = r.id AND u.deleted = 0) as user_count
     FROM sys_role r ${whereSql}
     ORDER BY r.sort ASC, r.id ASC
     LIMIT ? OFFSET ?`
  )
    .bind(...params, size, offset)
    .all<Record<string, unknown>>()

  return ok(c, buildPageResult(current, size, Number(countRow?.total ?? 0), listRes.results.map(mapRole)))
})

// GET /api/roles/:id
roles.get('/:id', requirePermission('system:role:list'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的角色 ID', 400)
  const row = await c.env.DB.prepare('SELECT * FROM sys_role WHERE id = ? AND deleted = 0')
    .bind(id)
    .first<Record<string, unknown>>()
  if (!row) return fail(c, '角色不存在', 404)
  return ok(c, mapRole(row))
})

// POST /api/roles
roles.post('/', requirePermission('system:role:edit'), async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = roleSchema.safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const data = parsed.data
  const exists = await c.env.DB.prepare('SELECT id FROM sys_role WHERE code = ?').bind(data.code).first()
  if (exists) return fail(c, '角色编码已存在', 400)

  const res = await c.env.DB.prepare(
    `INSERT INTO sys_role (name, code, description, sort, status, deleted) VALUES (?, ?, ?, ?, ?, 0)`
  )
    .bind(data.name, data.code, data.description || '', data.sort ?? 0, data.status ?? 1)
    .run()

  return ok(c, { id: Number(res.meta.last_row_id) }, '创建角色成功')
})

const roleStatusSchema = z.object({
  status: z.union([z.literal(0), z.literal(1)])
})

// PUT /api/roles/:id
roles.put('/:id', requirePermission('system:role:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的角色 ID', 400)

  const body = await c.req.json().catch(() => null)
  const parsed = roleSchema.partial().safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const existing = await c.env.DB.prepare('SELECT code FROM sys_role WHERE id = ? AND deleted = 0')
    .bind(id)
    .first<{ code: string }>()
  if (!existing) return fail(c, '角色不存在', 404)
  if (existing.code === 'admin' && d.status === 0) {
    return fail(c, '不能禁用超级管理员角色', 400)
  }

  await c.env.DB.prepare(
    `UPDATE sys_role
     SET name = COALESCE(?, name),
         description = COALESCE(?, description),
         sort = COALESCE(?, sort),
         status = COALESCE(?, status),
         update_time = datetime('now')
     WHERE id = ? AND deleted = 0`
  )
    .bind(d.name ?? null, d.description ?? null, d.sort ?? null, d.status ?? null, id)
    .run()

  if (d.status !== undefined) {
    await revokeSessionsForRole(c.env, id)
  }

  return ok(c, null, '更新角色成功')
})

// PUT /api/roles/:id/status
roles.put('/:id/status', requirePermission('system:role:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的角色 ID', 400)

  const body = await c.req.json().catch(() => null)
  const parsed = roleStatusSchema.safeParse(body)
  if (!parsed.success) return fail(c, '状态值必须为 0 或 1', 400)

  const { status } = parsed.data
  const role = await c.env.DB.prepare('SELECT code FROM sys_role WHERE id = ? AND deleted = 0')
    .bind(id)
    .first<{ code: string }>()
  if (!role) return fail(c, '角色不存在', 404)
  if (role.code === 'admin' && status === 0) {
    return fail(c, '不能禁用超级管理员角色', 400)
  }

  await c.env.DB.prepare(`UPDATE sys_role SET status = ?, update_time = datetime('now') WHERE id = ?`)
    .bind(status, id)
    .run()
  await revokeSessionsForRole(c.env, id)
  return ok(c, null, '状态更新成功')
})

// DELETE /api/roles/:id
roles.delete('/:id', requirePermission('system:role:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的角色 ID', 400)

  const role = await c.env.DB.prepare('SELECT code FROM sys_role WHERE id = ? AND deleted = 0')
    .bind(id)
    .first<{ code: string }>()
  if (!role) return fail(c, '角色不存在', 404)
  if (role.code === 'admin') return fail(c, '不能删除超级管理员角色', 400)

  await c.env.DB.prepare(`UPDATE sys_role SET deleted = 1, update_time = datetime('now') WHERE id = ?`)
    .bind(id)
    .run()
  await revokeSessionsForRole(c.env, id)
  return ok(c, null, '删除成功')
})

// GET /api/roles/:id/menus
roles.get('/:id/menus', requirePermission('system:role:list'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的角色 ID', 400)
  const res = await c.env.DB.prepare('SELECT menu_id FROM sys_role_menu WHERE role_id = ?')
    .bind(id)
    .all<{ menu_id: number }>()
  return ok(c, res.results.map((r) => Number(r.menu_id)))
})

// PUT /api/roles/:id/menus
roles.put('/:id/menus', requirePermission('system:role:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的角色 ID', 400)

  const role = await c.env.DB.prepare('SELECT id FROM sys_role WHERE id = ? AND deleted = 0')
    .bind(id)
    .first<{ id: number }>()
  if (!role) return fail(c, '角色不存在', 404)

  const body = (await c.req.json().catch(() => ({}))) as { menuIds?: unknown[] }
  const menuIds = Array.from(
    new Set(
      (Array.isArray(body.menuIds) ? body.menuIds : [])
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0)
    )
  )

  await c.env.DB.prepare('DELETE FROM sys_role_menu WHERE role_id = ?').bind(id).run()
  if (menuIds.length > 0) {
    await c.env.DB.batch(
      menuIds.map((mid) =>
        c.env.DB.prepare('INSERT OR IGNORE INTO sys_role_menu (role_id, menu_id) VALUES (?, ?)').bind(id, mid)
      )
    )
  }
  await revokeSessionsForRole(c.env, id)
  return ok(c, null, '权限分配成功')
})

export default roles
