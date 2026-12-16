import { Hono } from 'hono'
import { z } from 'zod'
import type { AppEnv } from '../types/env'
import { buildMenuTree, escapeLike, mapMenu, parsePositiveId } from '../lib/db'
import { revokeAllUserSessions } from '../lib/cache'
import { fail, ok } from '../lib/response'
import { authMiddleware, hasPermission, requirePermission } from '../middleware/auth'

const menus = new Hono<AppEnv>()
menus.use('*', authMiddleware)

async function revokeSessionsForMenu(env: AppEnv['Bindings'], menuId: number): Promise<void> {
  const rows = await env.DB.prepare(
    `SELECT DISTINCT ur.user_id
     FROM sys_user_role ur
     INNER JOIN sys_role_menu rm ON rm.role_id = ur.role_id
     WHERE rm.menu_id = ?`
  )
    .bind(menuId)
    .all<{ user_id: number }>()
  await Promise.all(rows.results.map((r) => revokeAllUserSessions(env.CACHE, Number(r.user_id))))
}

const menuSchema = z.object({
  parentId: z.number().int().default(0),
  name: z.string().min(1, '请输入菜单名称').max(50),
  path: z.string().max(100).optional().nullable(),
  component: z.string().max(100).optional().nullable(),
  icon: z.string().max(50).optional().nullable(),
  type: z.number().int().min(0).max(2).default(1),
  permission: z.string().max(100).optional().nullable(),
  sort: z.number().int().default(0),
  visible: z.number().int().min(0).max(1).default(1)
})

// GET /api/menus/tree
menus.get('/tree', async (c) => {
  const user = c.get('user')
  if (
    !hasPermission(user, 'system:menu:list') &&
    !hasPermission(user, 'system:role:list') &&
    !hasPermission(user, 'system:role:edit')
  ) {
    return fail(c, '没有权限查看菜单结构', 403, 403)
  }
  const res = await c.env.DB.prepare('SELECT * FROM sys_menu ORDER BY sort ASC, id ASC').all<
    Record<string, unknown>
  >()
  return ok(c, buildMenuTree(res.results.map(mapMenu)))
})

// GET /api/menus
menus.get('/', requirePermission('system:menu:list'), async (c) => {
  const { name, status } = c.req.query()
  const where: string[] = []
  const params: unknown[] = []

  if (name) {
    where.push("name LIKE ? ESCAPE '\\'")
    params.push(`%${escapeLike(name)}%`)
  }
  if (status !== undefined && status !== '') {
    where.push('visible = ?')
    params.push(Number(status))
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''
  const res = await c.env.DB.prepare(`SELECT * FROM sys_menu ${whereSql} ORDER BY sort ASC, id ASC`)
    .bind(...params)
    .all<Record<string, unknown>>()

  const mapped = res.results.map(mapMenu)
  return ok(c, where.length > 0 ? mapped : buildMenuTree(mapped))
})

// GET /api/menus/:id
menus.get('/:id', requirePermission('system:menu:list'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的菜单 ID', 400)
  const row = await c.env.DB.prepare('SELECT * FROM sys_menu WHERE id = ?')
    .bind(id)
    .first<Record<string, unknown>>()
  if (!row) return fail(c, '菜单不存在', 404)
  return ok(c, mapMenu(row))
})

// POST /api/menus
menus.post('/', requirePermission('system:menu:edit'), async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = menuSchema.safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `INSERT INTO sys_menu (parent_id, name, path, component, icon, type, permission, sort, visible)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(d.parentId, d.name, d.path ?? null, d.component ?? null, d.icon ?? null, d.type, d.permission ?? null, d.sort, d.visible)
    .run()

  return ok(c, { id: Number(res.meta.last_row_id) }, '创建菜单成功')
})

// PUT /api/menus/:id
menus.put('/:id', requirePermission('system:menu:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的菜单 ID', 400)

  const body = await c.req.json().catch(() => null)
  const parsed = menuSchema.partial().safeParse(body)
  if (!parsed.success) return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)

  const d = parsed.data
  const res = await c.env.DB.prepare(
    `UPDATE sys_menu
     SET parent_id = COALESCE(?, parent_id),
         name = COALESCE(?, name),
         path = COALESCE(?, path),
         component = COALESCE(?, component),
         icon = COALESCE(?, icon),
         type = COALESCE(?, type),
         permission = COALESCE(?, permission),
         sort = COALESCE(?, sort),
         visible = COALESCE(?, visible)
     WHERE id = ?`
  )
    .bind(
      d.parentId ?? null,
      d.name ?? null,
      d.path ?? null,
      d.component ?? null,
      d.icon ?? null,
      d.type ?? null,
      d.permission ?? null,
      d.sort ?? null,
      d.visible ?? null,
      id
    )
    .run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '菜单不存在', 404)

  if (d.permission !== undefined) {
    await revokeSessionsForMenu(c.env, id)
  }

  return ok(c, null, '更新菜单成功')
})

// PUT /api/menus/:id/visible
menus.put('/:id/visible', requirePermission('system:menu:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的菜单 ID', 400)

  const body = (await c.req.json().catch(() => null)) as { visible?: unknown } | null
  if (!body || (body.visible !== 0 && body.visible !== 1)) {
    return fail(c, 'visible 参数必须为 0 或 1', 400)
  }
  const res = await c.env.DB.prepare('UPDATE sys_menu SET visible = ? WHERE id = ?')
    .bind(body.visible, id)
    .run()
  if ((res.meta.changes ?? 0) === 0) return fail(c, '菜单不存在', 404)
  return ok(c, null, '可见性已更新')
})

// DELETE /api/menus/:id
menus.delete('/:id', requirePermission('system:menu:edit'), async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的菜单 ID', 400)

  const child = await c.env.DB.prepare('SELECT id FROM sys_menu WHERE parent_id = ? LIMIT 1').bind(id).first()
  if (child) return fail(c, '请先删除子菜单', 400)

  await revokeSessionsForMenu(c.env, id)
  const batchRes = await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM sys_role_menu WHERE menu_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM sys_menu WHERE id = ?').bind(id)
  ])
  if ((batchRes[1]?.meta.changes ?? 0) === 0) return fail(c, '菜单不存在', 404)
  return ok(c, null, '删除菜单成功')
})

export default menus
