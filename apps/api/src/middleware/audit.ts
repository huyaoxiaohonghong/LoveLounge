import type { MiddlewareHandler } from 'hono'
import type { AppEnv } from '../types/env'

const SENSITIVE_KEYS = new Set([
  'password',
  'oldpassword',
  'newpassword',
  'apikey',
  'api_key',
  'accesstoken',
  'refreshtoken',
  'codeverifier',
  'code',
  'token',
  'secret',
  'authorization',
  'cookie',
  'cf-turnstile-response',
  'turnstiletoken',
  'captchatoken'
])

function sanitizeValue(input: unknown): unknown {
  if (Array.isArray(input)) {
    return input.map(sanitizeValue)
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEYS.has(k.toLowerCase()) ? '***' : sanitizeValue(v)
    }
    return out
  }
  return input
}

export const auditLogMiddleware: MiddlewareHandler<AppEnv> = async (c, next) => {
  const method = c.req.method
  if (method === 'GET' || method === 'OPTIONS' || method === 'HEAD') {
    await next()
    return
  }

  const reqPath = new URL(c.req.url).pathname
  if (reqPath.startsWith('/api/public/') || reqPath === '/api/auth/captcha/verify') {
    await next()
    return
  }

  const start = Date.now()
  let sanitizedParams = ''

  const contentType = c.req.header('content-type') ?? ''
  const contentLength = Number(c.req.header('content-length') || 0)
  if (contentType.includes('application/json') && (!Number.isFinite(contentLength) || contentLength <= 65_536)) {
    try {
      const cloned = await c.req.raw.clone().json()
      sanitizedParams = JSON.stringify(sanitizeValue(cloned)).slice(0, 1000)
    } catch {
      sanitizedParams = ''
    }
  } else if (contentType.includes('multipart/form-data')) {
    sanitizedParams = '[multipart/form-data]'
  }

  let status = 1
  let errorMsg = ''

  try {
    await next()
    if (c.res.status >= 400) {
      status = 0
      errorMsg = `HTTP ${c.res.status}`
    }
  } catch (err) {
    status = 0
    errorMsg = err instanceof Error ? err.message : String(err)
    throw err
  } finally {
    const duration = Date.now() - start
    const user = c.get('user')
    const path = new URL(c.req.url).pathname
    const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || '127.0.0.1'
    const operation = `${method} ${path}`

    const writePromise = c.env.DB.prepare(
      `INSERT INTO sys_log (user_id, username, operation, method, params, ip, duration, status, error_msg)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        user?.userId ?? null,
        user?.username ?? 'anonymous',
        operation,
        operation,
        sanitizedParams,
        ip,
        duration,
        status,
        errorMsg.slice(0, 500)
      )
      .run()
      .catch(() => {
        // Never let audit logging break the primary response
      })

    try {
      c.executionCtx.waitUntil(writePromise)
    } catch {
      // Fallback for test environments without ExecutionContext
      await writePromise
    }
  }
}
