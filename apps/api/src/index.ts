import { Hono } from 'hono'
import { cors } from 'hono/cors'
import type { AppEnv } from './types/env'
import { redactSecrets } from './lib/crypto'
import { fail, ok } from './lib/response'
import { auditLogMiddleware } from './middleware/audit'
import authRoutes from './routes/auth'
import usersRoutes from './routes/users'
import rolesRoutes from './routes/roles'
import menusRoutes from './routes/menus'
import loveCardsRoutes from './routes/loveCards'
import cocktailRoutes from './routes/cocktail'
import filesRoutes from './routes/files'
import aiConfigRoutes from './routes/aiConfig'
import geminiOAuthRoutes from './routes/geminiOAuth'
import systemRoutes from './routes/system'
import publicRoutes from './routes/public'

const app = new Hono<AppEnv>()

const PAGES_PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+\.lovelounge-(web|admin)\.pages\.dev$/i
const LOCAL_DEV_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i

// Global CORS (Supports Cloudflare Pages + Workers cross-origin or same-origin deployment)
app.use(
  '/api/*',
  cors({
    origin: (origin, c) => {
      const configured = c.env.CORS_ORIGIN?.trim()
      const isProd = c.env.APP_ENV === 'production'
      if (!configured || configured === '*') {
        return isProd ? '' : origin || '*'
      }
      if (!origin) return ''
      const allowed = configured.split(',').map((s: string) => s.trim())
      if (
        allowed.includes(origin) ||
        PAGES_PREVIEW_ORIGIN.test(origin) ||
        (!isProd && LOCAL_DEV_ORIGIN.test(origin))
      ) {
        return origin
      }
      return ''
    },
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    exposeHeaders: ['Content-Length', 'ETag'],
    credentials: true,
    maxAge: 86400
  })
)

// Baseline API security response headers
app.use('/api/*', async (c, next) => {
  await next()
  if (!c.res.headers.has('X-Content-Type-Options')) {
    c.res.headers.set('X-Content-Type-Options', 'nosniff')
  }
  if (!c.res.headers.has('X-Frame-Options')) {
    c.res.headers.set('X-Frame-Options', 'DENY')
  }
  if (!c.res.headers.has('Referrer-Policy')) {
    c.res.headers.set('Referrer-Policy', 'no-referrer')
  }
})

// Audit logging for mutating API requests
app.use('/api/*', auditLogMiddleware)

// Health check verifying Cloudflare bindings
app.get('/api/health', async (c) => {
  let dbStatus = 'ok'
  try {
    await c.env.DB.prepare('SELECT 1').first()
  } catch {
    dbStatus = 'error'
  }

  return ok(c, {
    service: 'lovelounge-api',
    runtime: 'edge',
    bindings: {
      d1: dbStatus,
      kv: Boolean(c.env.CACHE),
      r2: Boolean(c.env.BUCKET)
    },
    timestamp: new Date().toISOString()
  })
})

// Public Cloudflare R2 object proxy (works out-of-the-box without requiring custom R2 public domain)
app.get('/api/r2/*', async (c) => {
  let key = ''
  try {
    key = decodeURIComponent(c.req.path.replace(/^\/api\/r2\//, ''))
  } catch {
    return fail(c, '非法对象路径', 400)
  }
  if (!key || key.includes('..') || key.startsWith('/')) {
    return fail(c, '非法对象路径', 400)
  }

  const object = await c.env.BUCKET.get(key)
  if (!object) {
    return c.notFound()
  }

  const headers = new Headers()
  object.writeHttpMetadata(headers)
  headers.set('etag', object.httpEtag)
  headers.set('x-content-type-options', 'nosniff')
  headers.set('content-security-policy', "default-src 'none'; sandbox")
  const ct = (headers.get('content-type') || '').split(';')[0].trim().toLowerCase()
  const safeInlineImages = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp'])
  if (!safeInlineImages.has(ct) && !headers.has('content-disposition')) {
    headers.set('content-disposition', 'attachment')
  }
  if (!headers.has('cache-control')) {
    headers.set('cache-control', 'public, max-age=31536000, immutable')
  }

  const ifNoneMatch = c.req.header('if-none-match')
  if (ifNoneMatch && (ifNoneMatch === object.httpEtag || ifNoneMatch === `W/${object.httpEtag}`)) {
    return new Response(null, { status: 304, headers })
  }

  return new Response(object.body, { headers })
})

// API Routes
app.route('/api/public', publicRoutes)
app.route('/api/auth', authRoutes)
app.route('/api/users', usersRoutes)
app.route('/api/roles', rolesRoutes)
app.route('/api/menus', menusRoutes)
app.route('/api/love-cards', loveCardsRoutes)
app.route('/api/cocktail', cocktailRoutes)
app.route('/api/files', filesRoutes)
app.route('/api/system/ai-config', aiConfigRoutes)
app.route('/api/gemini/oauth', geminiOAuthRoutes)
app.route('/api/system', systemRoutes)

// Global Error & 404 Handlers
app.notFound((c) => fail(c, '请求的接口不存在', 404, 404))

app.onError((err, c) => {
  const safeError = redactSecrets(err.message || String(err))
  console.error(
    JSON.stringify({
      level: 'error',
      service: 'lovelounge-api',
      method: c.req.method,
      path: new URL(c.req.url).pathname,
      error: safeError
    })
  )
  const message =
    c.env.APP_ENV === 'production' ? '服务器内部错误' : safeError || '服务器内部错误'
  return fail(c, message, 500, 500)
})

export default app
