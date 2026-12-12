import type { MiddlewareHandler } from 'hono'
import type { AppEnv, AuthContextUser } from '../types/env'
import { getJwtSecret, verifyJwt } from '../lib/crypto'
import { getSession, getUserRevokedBefore } from '../lib/cache'
import { ADMIN_SESSION_COOKIE_NAME, readCookie } from '../lib/turnstile'
import { fail } from '../lib/response'

export function isAdmin(user: AuthContextUser | undefined): boolean {
  if (!user) return false
  return user.roles.includes('admin') || user.permissions.includes('*:*:*')
}

export function hasPermission(user: AuthContextUser | undefined, required: string): boolean {
  if (!user) return false
  if (isAdmin(user)) return true
  if (user.permissions.includes(required)) return true

  // Support module wildcard e.g. "love:card:*" or "system:*"
  const parts = required.split(':')
  for (let i = parts.length - 1; i > 0; i--) {
    const wildcard = [...parts.slice(0, i), '*'].join(':')
    if (user.permissions.includes(wildcard)) return true
  }
  return false
}

export const authMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const authHeader = c.req.header('Authorization')
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const cookieToken = readCookie(c.req.header('Cookie'), ADMIN_SESSION_COOKIE_NAME) || ''
  const token = bearerToken || cookieToken

  if (!token) {
    return fail(c, '未授权，请先登录', 401, 401)
  }

  const payload = await verifyJwt(token, getJwtSecret(c.env))
  if (!payload) {
    return fail(c, '登录凭证无效或已过期', 401, 401)
  }

  const [session, revokedBefore] = await Promise.all([
    getSession(c.env.CACHE, payload.jti),
    getUserRevokedBefore(c.env.CACHE, payload.uid)
  ])
  if (!session || session.userId !== payload.uid) {
    return fail(c, '会话已失效，请重新登录', 401, 401)
  }
  if (revokedBefore > 0 && payload.iat < revokedBefore) {
    return fail(c, '会话已失效，请重新登录', 401, 401)
  }

  c.set('user', session)
  await next()
}

export function requirePermission(permission: string): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = c.get('user')
    if (!hasPermission(user, permission)) {
      return fail(c, '没有权限执行该操作', 403, 403)
    }
    await next()
  }
}
