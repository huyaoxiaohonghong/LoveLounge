import { Hono } from 'hono'
import { cors } from 'hono/cors'
import type { AppEnv } from './types/env'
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

// Global CORS (Supports Cloudflare Pages + Workers cross-origin or same-origin deployment)
app.use(
  '/api/*',
  cors({
    origin: (origin, c) => {
      const configured = c.env.CORS_ORIGIN?.trim()
      if (!configured || configured === '*') return origin || '*'
      const allowed = configured.split(',').map((s: string) => s.trim())
      return origin && allowed.includes(origin) ? origin : allowed[0]
    },
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    exposeHeaders: ['Content-Length', 'ETag'],
    maxAge: 86400
  })
)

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
    runtime: 'cloudflare-workers',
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
  const key = decodeURIComponent(c.req.path.replace(/^\/api\/r2\//, ''))
  if (!key || key.includes('..')) {
    return fail(c, '非法对象路径', 400)
  }

  const object = await c.env.BUCKET.get(key)
  if (!object) {
    return c.notFound()
  }

  const headers = new Headers()
  object.writeHttpMetadata(headers)
  headers.set('etag', object.httpEtag)
  if (!headers.has('cache-control')) {
    headers.set('cache-control', 'public, max-age=31536000, immutable')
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
  console.error('[Workers Error]', err)
  return fail(c, err.message || '服务器内部错误', 500, 500)
})

export default app
