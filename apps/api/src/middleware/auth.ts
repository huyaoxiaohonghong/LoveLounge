import type { Context, MiddlewareHandler } from 'hono'
import type { AppEnv, AuthContextUser } from '../types/env'
import { getJwtSecret, verifyJwt } from '../lib/crypto'
import { getSession, getUserRevokedBefore } from '../lib/cache'
import {
  ADMIN_SESSION_COOKIE_NAME,
  getExpectedHostnames,
  readCookie,
  resolveEffectiveHostname
} from '../lib/turnstile'
import { fail } from '../lib/response'

const SAFE_READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

function verifyCookieMutationOrigin(c: Context<AppEnv>): boolean {
  const secFetchSite = (c.req.header('Sec-Fetch-Site') ?? '').trim().toLowerCase()
  if (secFetchSite === 'cross-site') {
    return false
  }

  const originHeader = c.req.header('Origin')?.trim()
  const refererHeader = c.req.header('Referer')?.trim()
  if (originHeader === 'null') {
    return false
  }

  const sourceRaw = originHeader || refererHeader || ''
  if (!sourceRaw) {
    // In production, block Referer-stripped form-POST CSRF unless custom XHR header is present
    if (c.env.APP_ENV === 'production') {
      return Boolean(c.req.header('X-Requested-With')?.trim())
    }
    return true
  }

  let sourceHostname: string
  try {
    sourceHostname = new URL(sourceRaw).hostname.trim().toLowerCase()
  } catch {
    return false
  }
  if (!sourceHostname) return false

  const adminHosts = getExpectedHostnames(c.env, 'admin_login')
  if (c.env.FRONTEND_URL) {
    try {
      adminHosts.add(new URL(c.env.FRONTEND_URL).hostname.trim().toLowerCase())
    } catch {
      // Ignore malformed optional FRONTEND_URL
    }
  }

  // Prevent sibling guest-portal subdomains (e.g. chengduxiaotiantian.cyou) from forging
  // SameSite=Lax cookie mutations against admin.chengduxiaotiantian.cyou
  if (c.env.TURNSTILE_WEB_HOSTNAMES) {
    const webHosts = getExpectedHostnames(c.env, 'web_entry')
    if (webHosts.has(sourceHostname) && !adminHosts.has(sourceHostname)) {
      return false
    }
  }

  const effectiveHost = resolveEffectiveHostname(c, 'admin')
  return sourceHostname === effectiveHost || adminHosts.has(sourceHostname)
}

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

  // Enforce strict Origin / Sec-Fetch-Site CSRF defense when mutating state via cookie auth
  if (!bearerToken && cookieToken && !SAFE_READ_METHODS.has(c.req.method.toUpperCase())) {
    if (!verifyCookieMutationOrigin(c)) {
      return fail(c, '跨站安全校验未通过，拒绝执行变更请求', 403, 403)
    }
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
