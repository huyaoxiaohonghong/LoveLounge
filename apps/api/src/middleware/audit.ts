import type { MiddlewareHandler } from 'hono'
import type { AppEnv } from '../types/env'
import { redactSecrets } from '../lib/crypto'

const MAX_AUDIT_BODY_BYTES = 65_536
const decoder = new TextDecoder()

const SENSITIVE_KEYS = new Set([
  'password',
  'oldpassword',
  'newpassword',
  'apikey',
  'api_key',
  'accesstoken',
  'access_token',
  'refreshtoken',
  'refresh_token',
  'codeverifier',
  'code_verifier',
  'clientsecret',
  'client_secret',
  'jwt_secret',
  'encryption_key',
  'turnstile_secret',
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

async function readBoundedJsonAuditParams(rawReq: Request): Promise<string> {
  const clHeader = rawReq.headers.get('content-length')
  if (clHeader !== null) {
    const contentLength = Number(clHeader)
    if (!Number.isFinite(contentLength) || contentLength > MAX_AUDIT_BODY_BYTES) {
      return '[payload > 64KB]'
    }
    if (contentLength <= 0) {
      return ''
    }
  }

  const stream = rawReq.clone().body
  if (!stream) return ''

  const reader = stream.getReader()
  const chunks: Uint8Array[] = []
  let total = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        total += value.byteLength
        if (total > MAX_AUDIT_BODY_BYTES) {
          await reader.cancel().catch(() => {})
          return '[payload > 64KB]'
        }
        chunks.push(value)
      }
    }
  } catch {
    return ''
  } finally {
    reader.releaseLock()
  }

  if (total === 0) return ''
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }

  try {
    const parsed = JSON.parse(decoder.decode(merged))
    return JSON.stringify(sanitizeValue(parsed)).slice(0, 1000)
  } catch {
    return ''
  }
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
  if (contentType.includes('application/json')) {
    sanitizedParams = await readBoundedJsonAuditParams(c.req.raw)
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
    const rawIp = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || '127.0.0.1'
    const ip = rawIp.split(',')[0].trim().slice(0, 64) || '127.0.0.1'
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
        redactSecrets(errorMsg).slice(0, 500)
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
