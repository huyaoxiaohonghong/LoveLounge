import { Hono } from 'hono'
import { z } from 'zod'
import type { AppEnv } from '../types/env'
import { getJwtSecret, hashPassword, signJwt, verifyPassword } from '../lib/crypto'
import { buildMenuTree, mapMenu, mapSysLog } from '../lib/db'
import { ok, fail } from '../lib/response'
import {
  CACHE_KEYS,
  kvDelete,
  kvGetJson,
  kvSetJson,
  revokeAllUserSessions,
  revokeSession,
  saveSession,
  type CachedSession
} from '../lib/cache'
import { authMiddleware } from '../middleware/auth'
import { uploadFileToR2AndSave, validateUploadPayload } from '../services/r2'
import {
  buildAdminSessionSetCookie,
  HUMAN_PASS_COOKIE_NAME,
  isTurnstileEnforced,
  readCookie,
  verifyHumanPass,
  verifyTurnstileToken
} from '../lib/turnstile'
import {
  checkAndBumpCaptchaRateLimit,
  checkAndBumpCaptchaVerifyRateLimit,
  createStoredSliderCaptcha,
  verifyAndConsumeCaptchaPass,
  verifyStoredSliderCaptcha
} from '../lib/sliderCaptcha'
import { parseUtcTimestampMs } from '../lib/time'

const auth = new Hono<AppEnv>()

function getClientIp(c: { req: { header: (name: string) => string | undefined } }): string {
  return (c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || '127.0.0.1')
    .split(',')[0]
    .trim()
    .slice(0, 64)
}

const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名').max(50),
  password: z.string().min(1, '请输入密码').max(128),
  captchaToken: z.string().optional().default(''),
  'cf-turnstile-response': z.string().optional().default(''),
  rememberMe: z.boolean().optional()
})

const sliderVerifySchema = z.object({
  captchaId: z.string().min(8, '无效的验证标识').max(64),
  x: z.number().min(0).max(320),
  durationMs: z.number().min(0).max(60000),
  trail: z
    .array(
      z.object({
        x: z.number(),
        y: z.number(),
        t: z.number()
      })
    )
    .min(1, '验证轨迹不能为空')
    .max(240, '验证轨迹过长')
})

const profileSchema = z.object({
  nickname: z.string().min(1).max(50).optional(),
  email: z.string().max(100).optional(),
  phone: z.string().max(20).optional(),
  bio: z.string().max(300).optional(),
  avatar: z
    .string()
    .max(500)
    .refine(
      (v) => !v || v.startsWith('/api/r2/') || /^https:\/\//i.test(v),
      '头像地址仅支持站内媒体库路径或 HTTPS 链接'
    )
    .optional()
})

const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, '请输入当前密码'),
  newPassword: z.string().min(6, '新密码至少6位').max(100)
})

async function loadUserAuthBundle(db: D1Database, userId: number) {
  const userRow = await db
    .prepare('SELECT * FROM sys_user WHERE id = ? AND deleted = 0 LIMIT 1')
    .bind(userId)
    .first<Record<string, unknown>>()
  if (!userRow) return null

  const rolesRes = await db
    .prepare(
      `SELECT r.id, r.code, r.name FROM sys_role r
       INNER JOIN sys_user_role ur ON ur.role_id = r.id
       WHERE ur.user_id = ? AND r.deleted = 0 AND r.status = 1`
    )
    .bind(userId)
    .all<{ id: number; code: string; name: string }>()

  const roles = rolesRes.results.map((r) => r.code)
  const isAdminRole = roles.includes('admin')

  const menuQuery = isAdminRole
    ? db.prepare('SELECT * FROM sys_menu ORDER BY sort ASC, id ASC').all<Record<string, unknown>>()
    : db
        .prepare(
          `SELECT DISTINCT m.* FROM sys_menu m
           INNER JOIN sys_role_menu rm ON rm.menu_id = m.id
           INNER JOIN sys_user_role ur ON ur.role_id = rm.role_id
           WHERE ur.user_id = ?
           ORDER BY m.sort ASC, m.id ASC`
        )
        .bind(userId)
        .all<Record<string, unknown>>()

  const menuRows = (await menuQuery).results
  const allMenus = menuRows.map(mapMenu)
  const permissions = isAdminRole
    ? ['*:*:*']
    : Array.from(new Set(allMenus.map((m) => m.permission).filter((p): p is string => Boolean(p))))

  const navMenus = buildMenuTree(allMenus.filter((m) => m.type !== 2 && m.visible === 1))

  return {
    userRow,
    roles,
    permissions,
    menus: navMenus
  }
}

const LOGIN_MAX_FAILURES = 10
const LOGIN_LOCK_TTL = 600 // 10 minutes

// GET /api/auth/captcha
auth.get('/captcha', async (c) => {
  const clientIp = getClientIp(c)
  const rate = await checkAndBumpCaptchaRateLimit(c.env.CACHE, clientIp)
  if (!rate.allowed) {
    return fail(c, '获取滑动验证码过于频繁，请稍后再试', 429, 429)
  }

  c.header('Cache-Control', 'no-store')
  const challenge = await createStoredSliderCaptcha(c.env.CACHE, clientIp)
  return ok(c, challenge)
})

// POST /api/auth/captcha/verify
auth.post('/captcha/verify', async (c) => {
  const clientIp = getClientIp(c)
  const verifyRate = await checkAndBumpCaptchaVerifyRateLimit(c.env.CACHE, clientIp)
  if (!verifyRate.allowed) {
    return fail(c, '验证尝试过于频繁，请稍后再试', 429, 429)
  }

  const body = await c.req.json().catch(() => null)
  const parsed = sliderVerifySchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, parsed.error.errors[0]?.message || '验证参数格式错误', 400)
  }

  const outcome = await verifyStoredSliderCaptcha(
    c.env.CACHE,
    getJwtSecret(c.env),
    clientIp,
    parsed.data
  )

  if (!outcome.ok) {
    return c.json(
      {
        code: outcome.status,
        message: outcome.message,
        data: {
          needRefresh: outcome.needRefresh,
          attemptsLeft: outcome.attemptsLeft
        },
        timestamp: Date.now()
      },
      outcome.status
    )
  }

  return ok(c, outcome.data)
})

// POST /api/auth/login
auth.post('/login', async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)
  }

  const { username, password, captchaToken, rememberMe } = parsed.data
  const clientIp = getClientIp(c)
  const failKey = CACHE_KEYS.loginAttempts(clientIp, username)
  const failState = (await kvGetJson<{ count: number }>(c.env.CACHE, failKey)) ?? { count: 0 }
  if (failState.count >= LOGIN_MAX_FAILURES) {
    return fail(c, '登录尝试次数过多，请 10 分钟后再试', 429, 429)
  }

  let humanVerified = !isTurnstileEnforced(c.env)
  if (!humanVerified) {
    const reqHost = (c.req.header('X-Forwarded-Host') || new URL(c.req.url).hostname)
      .split(',')[0]
      .trim()
      .toLowerCase()
      .split(':')[0]
    const passCookie = readCookie(c.req.header('Cookie'), HUMAN_PASS_COOKIE_NAME)
    if (passCookie && (await verifyHumanPass(passCookie, 'admin', c.env, reqHost))) {
      humanVerified = true
    } else if (parsed.data['cf-turnstile-response']) {
      const turnstileCheck = await verifyTurnstileToken(
        c.env,
        parsed.data['cf-turnstile-response'],
        'admin_login',
        clientIp
      )
      humanVerified = turnstileCheck.ok
    }
  }

  if (!humanVerified) {
    return fail(c, '人机安全验证未通过或已过期，请重新完成验证', 403, 403)
  }

  const captchaCheck = await verifyAndConsumeCaptchaPass(
    c.env.CACHE,
    getJwtSecret(c.env),
    captchaToken,
    clientIp
  )
  if (!captchaCheck.ok) {
    return fail(c, captchaCheck.reason, 403, 403)
  }

  const recordFailure = async () => {
    await kvSetJson(c.env.CACHE, failKey, { count: failState.count + 1 }, LOGIN_LOCK_TTL)
  }

  const userRow = await c.env.DB.prepare(
    'SELECT * FROM sys_user WHERE username = ? AND deleted = 0 LIMIT 1'
  )
    .bind(username)
    .first<Record<string, unknown>>()

  if (!userRow) {
    await recordFailure()
    return fail(c, '用户名或密码错误', 401)
  }

  const valid = await verifyPassword(password, String(userRow.password ?? ''))
  if (!valid) {
    await recordFailure()
    return fail(c, '用户名或密码错误', 401)
  }

  if (Number(userRow.status) !== 1) {
    return fail(c, '账号已被禁用，请联系管理员', 403)
  }

  if (failState.count > 0) {
    await c.env.CACHE.delete(failKey)
  }

  const userId = Number(userRow.id)
  const bundle = await loadUserAuthBundle(c.env.DB, userId)
  if (!bundle) {
    return fail(c, '用户状态异常', 500)
  }

  const jti = crypto.randomUUID()
  const token = await signJwt({ sub: username, uid: userId, jti }, getJwtSecret(c.env), 86_400)

  const session: CachedSession = {
    userId,
    username,
    nickname: String(userRow.nickname ?? username),
    avatar: String(userRow.avatar ?? ''),
    email: String(userRow.email ?? ''),
    phone: String(userRow.phone ?? ''),
    bio: String(userRow.bio ?? ''),
    roles: bundle.roles,
    permissions: bundle.permissions,
    jti
  }

  await saveSession(c.env.CACHE, session)
  c.header('Set-Cookie', buildAdminSessionSetCookie(c, token, rememberMe !== false))
  return ok(c, { token }, '登录成功')
})

// GET /api/auth/info
auth.get('/info', authMiddleware, async (c) => {
  const currentUser = c.get('user')!
  const bundle = await loadUserAuthBundle(c.env.DB, currentUser.userId)
  if (!bundle) {
    return fail(c, '用户不存在', 404)
  }

  return ok(c, {
    userId: currentUser.userId,
    username: String(bundle.userRow.username ?? ''),
    nickname: String(bundle.userRow.nickname ?? ''),
    avatar: String(bundle.userRow.avatar ?? ''),
    email: String(bundle.userRow.email ?? ''),
    phone: String(bundle.userRow.phone ?? ''),
    bio: String(bundle.userRow.bio ?? ''),
    roles: bundle.roles,
    permissions: bundle.permissions,
    menus: bundle.menus
  })
})

// POST /api/auth/logout
auth.post('/logout', authMiddleware, async (c) => {
  const user = c.get('user')!
  await revokeSession(c.env.CACHE, user.jti, user.userId)
  c.header('Set-Cookie', buildAdminSessionSetCookie(c, null))
  return ok(c, null, '已退出登录')
})

// PUT /api/auth/profile
auth.put('/profile', authMiddleware, async (c) => {
  const user = c.get('user')!
  const body = await c.req.json().catch(() => null)
  const parsed = profileSchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)
  }

  const data = parsed.data
  await c.env.DB.prepare(
    `UPDATE sys_user
     SET nickname = COALESCE(?, nickname),
         email = COALESCE(?, email),
         phone = COALESCE(?, phone),
         bio = COALESCE(?, bio),
         avatar = COALESCE(?, avatar),
         update_time = datetime('now')
     WHERE id = ? AND deleted = 0`
  )
    .bind(
      data.nickname ?? null,
      data.email ?? null,
      data.phone ?? null,
      data.bio ?? null,
      data.avatar ?? null,
      user.userId
    )
    .run()

  // Sync updated profile to active KV session and clear nickname-dependent caches
  await Promise.all([
    saveSession(c.env.CACHE, {
      ...user,
      nickname: data.nickname ?? user.nickname,
      email: data.email ?? user.email,
      phone: data.phone ?? user.phone,
      bio: data.bio ?? user.bio,
      avatar: data.avatar ?? user.avatar
    }),
    ...(data.nickname !== undefined
      ? [
          kvDelete(
            c.env.CACHE,
            CACHE_KEYS.galaxyCards,
            CACHE_KEYS.galaxyCocktails,
            CACHE_KEYS.portalData
          )
        ]
      : [])
  ])

  return ok(c, null, '个人信息更新成功')
})

// POST /api/auth/avatar
auth.post('/avatar', authMiddleware, async (c) => {
  const user = c.get('user')!
  const formData = await c.req.formData()
  const raw = formData.get('file') as unknown
  if (!raw || typeof raw !== 'object' || !('arrayBuffer' in raw)) {
    return fail(c, '请选择要上传的头像文件', 400)
  }
  const file = raw as { name?: string; type?: string; size: number; arrayBuffer: () => Promise<ArrayBuffer> }
  if (file.size > 5 * 1024 * 1024) {
    return fail(c, '头像大小不能超过 5MB', 400)
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  const checked = validateUploadPayload(bytes, file.type || '', { imageOnly: true })
  if (!checked.ok) {
    return fail(c, checked.message, 400)
  }

  const uploaded = await uploadFileToR2AndSave(c.env, {
    data: bytes,
    originalName: file.name || `avatar.${checked.ext}`,
    contentType: checked.mime,
    folder: 'avatars',
    userId: user.userId
  })

  await c.env.DB.prepare(
    `UPDATE sys_user SET avatar = ?, update_time = datetime('now') WHERE id = ?`
  )
    .bind(uploaded.url, user.userId)
    .run()

  await Promise.all([
    saveSession(c.env.CACHE, { ...user, avatar: uploaded.url }),
    kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview)
  ])

  return ok(c, { url: uploaded.url }, '头像上传成功')
})

// PUT /api/auth/password
auth.put('/password', authMiddleware, async (c) => {
  const user = c.get('user')!
  const body = await c.req.json().catch(() => null)
  const parsed = changePasswordSchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, parsed.error.errors[0]?.message || '参数错误', 400)
  }

  const row = await c.env.DB.prepare('SELECT password FROM sys_user WHERE id = ? AND deleted = 0')
    .bind(user.userId)
    .first<{ password: string }>()
  if (!row) return fail(c, '用户不存在', 404)

  const matches = await verifyPassword(parsed.data.oldPassword, row.password)
  if (!matches) {
    return fail(c, '当前密码不正确', 400)
  }

  const newHash = await hashPassword(parsed.data.newPassword)
  await c.env.DB.prepare(
    `UPDATE sys_user SET password = ?, update_time = datetime('now') WHERE id = ?`
  )
    .bind(newHash, user.userId)
    .run()

  // Revoke all active sessions to force fresh login across devices
  await revokeAllUserSessions(c.env.CACHE, user.userId)
  c.header('Set-Cookie', buildAdminSessionSetCookie(c, null))
  return ok(c, null, '密码修改成功，请重新登录')
})

// GET /api/auth/stats (Personal dashboard stats & recent login/operation logs)
auth.get('/stats', authMiddleware, async (c) => {
  const user = c.get('user')!
  const [cardStats, cocktailStats, userRow, logsRes] = await Promise.all([
    c.env.DB.prepare(
      'SELECT COUNT(*) as cnt, COALESCE(SUM(like_count), 0) as likes, COALESCE(SUM(view_count), 0) as views FROM love_card WHERE user_id = ?'
    )
      .bind(user.userId)
      .first<{ cnt: number; likes: number; views: number }>(),
    c.env.DB.prepare(
      'SELECT COUNT(*) as cnt, COALESCE(SUM(like_count), 0) as likes, COALESCE(SUM(view_count), 0) as views FROM cocktail_creation WHERE user_id = ?'
    )
      .bind(user.userId)
      .first<{ cnt: number; likes: number; views: number }>(),
    c.env.DB.prepare('SELECT create_time FROM sys_user WHERE id = ?')
      .bind(user.userId)
      .first<{ create_time: string }>(),
    c.env.DB.prepare(
      'SELECT * FROM sys_log WHERE user_id = ? OR username = ? ORDER BY create_time DESC LIMIT 10'
    )
      .bind(user.userId, user.username)
      .all<Record<string, unknown>>()
  ])

  const joinedMs = parseUtcTimestampMs(userRow?.create_time) ?? Date.now()
  const joinedDays = Math.max(1, Math.ceil((Date.now() - joinedMs) / 86_400_000))

  return ok(c, {
    loveCardCount: Number(cardStats?.cnt ?? 0),
    cocktailCount: Number(cocktailStats?.cnt ?? 0),
    totalLikes: Number(cardStats?.likes ?? 0) + Number(cocktailStats?.likes ?? 0),
    totalViews: Number(cardStats?.views ?? 0) + Number(cocktailStats?.views ?? 0),
    joinedDays,
    recentLogs: logsRes.results.map(mapSysLog)
  })
})

export default auth
