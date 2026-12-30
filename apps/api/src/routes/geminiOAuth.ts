import { Hono } from 'hono'
import type { AppEnv } from '../types/env'
import {
  decryptSecret,
  encryptSecret,
  generatePkcePair,
  getEncryptionKey,
  getJwtSecret,
  redactSecrets,
  signOAuthState,
  verifyOAuthState
} from '../lib/crypto'
import { CACHE_KEYS, kvGetJson, kvSetJson } from '../lib/cache'
import { fail, ok } from '../lib/response'
import { authMiddleware, requirePermission } from '../middleware/auth'
import { getValidOAuthToken } from '../services/ai'

// Native Cloudflare Workers Google OAuth2 + PKCE routes
// Replaces the legacy standalone Node.js gemini-service completely!
const geminiOAuth = new Hono<AppEnv>()

const OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/cloud-platform',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
]

async function exchangeCodeAndPersist(
  env: AppEnv['Bindings'],
  userId: number,
  code: string,
  codeVerifier?: string | null
) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new Error('服务端未配置 GOOGLE_CLIENT_ID Secret')
  }

  const redirectUri = env.GOOGLE_REDIRECT_URI || 'http://localhost:8787/api/gemini/oauth/callback'
  const tokenParams = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    code,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri
  })
  if (env.GOOGLE_CLIENT_SECRET) {
    tokenParams.set('client_secret', env.GOOGLE_CLIENT_SECRET)
  }
  if (codeVerifier) {
    tokenParams.set('code_verifier', codeVerifier)
  }

  const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenParams,
    signal: AbortSignal.timeout(12_000)
  })

  if (!tokenResp.ok) {
    const errText = await tokenResp.text().catch(() => tokenResp.statusText)
    throw new Error(`Google Token 交换失败: ${redactSecrets(errText).slice(0, 200)}`)
  }

  const tokens = (await tokenResp.json()) as {
    access_token: string
    refresh_token?: string
    expires_in?: number
  }

  const userResp = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
    signal: AbortSignal.timeout(12_000)
  })
  const userInfo = userResp.ok
    ? ((await userResp.json()) as { email?: string; name?: string; picture?: string })
    : {}

  const keyMaterial = getEncryptionKey(env)
  const encAccess = await encryptSecret(tokens.access_token, keyMaterial)
  const encRefresh = tokens.refresh_token ? await encryptSecret(tokens.refresh_token, keyMaterial) : ''
  const expiresAt = new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000).toISOString()

  const existing = await env.DB.prepare('SELECT id, refresh_token FROM gemini_oauth_config WHERE user_id = ?')
    .bind(userId)
    .first<{ id: number; refresh_token: string }>()

  if (!existing) {
    await env.DB.prepare(
      `INSERT INTO gemini_oauth_config
       (user_id, access_token, refresh_token, expires_at, email, name, picture, enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
    )
      .bind(userId, encAccess, encRefresh, expiresAt, userInfo.email || '', userInfo.name || '', userInfo.picture || '')
      .run()
  } else {
    await env.DB.prepare(
      `UPDATE gemini_oauth_config
       SET access_token = ?,
           refresh_token = CASE WHEN ? != '' THEN ? ELSE refresh_token END,
           expires_at = ?,
           email = ?,
           name = ?,
           picture = ?,
           enabled = 1,
           update_time = datetime('now')
       WHERE id = ?`
    )
      .bind(
        encAccess,
        encRefresh,
        encRefresh,
        expiresAt,
        userInfo.email || '',
        userInfo.name || '',
        userInfo.picture || '',
        existing.id
      )
      .run()
  }
}

// Public GET /api/gemini/oauth/callback (Google redirect endpoint - verified via HMAC state + KV PKCE)
geminiOAuth.get('/callback', async (c) => {
  const frontendUrl = (c.env.FRONTEND_URL || 'http://localhost:5174').replace(/\/$/, '')
  const code = c.req.query('code')
  const state = c.req.query('state')
  const error = c.req.query('error')

  if (error || !code || !state) {
    const msg = encodeURIComponent(error || '缺少授权参数')
    return c.redirect(`${frontendUrl}/system/ai-config?oauth=error&message=${msg}`)
  }

  const verified = await verifyOAuthState(state, getJwtSecret(c.env))
  if (!verified) {
    const msg = encodeURIComponent('OAuth state 无效或已过期')
    return c.redirect(`${frontendUrl}/system/ai-config?oauth=error&message=${msg}`)
  }

  try {
    const pkce = await kvGetJson<{ codeVerifier: string; userId: number }>(
      c.env.CACHE,
      CACHE_KEYS.oauthPkce(verified.nonce)
    )
    await c.env.CACHE.delete(CACHE_KEYS.oauthPkce(verified.nonce))

    if (!pkce || pkce.userId !== verified.userId) {
      const msg = encodeURIComponent('OAuth PKCE 会话已失效或已被使用，请重新发起授权')
      return c.redirect(`${frontendUrl}/system/ai-config?oauth=error&message=${msg}`)
    }

    await exchangeCodeAndPersist(c.env, verified.userId, code, pkce.codeVerifier)
    return c.redirect(`${frontendUrl}/system/ai-config?oauth=success`)
  } catch (err) {
    const msg = encodeURIComponent(
      redactSecrets(err instanceof Error ? err.message : 'OAuth 授权失败').slice(0, 200)
    )
    return c.redirect(`${frontendUrl}/system/ai-config?oauth=error&message=${msg}`)
  }
})

// All other endpoints require authenticated admin/config permission
geminiOAuth.use('/auth-url', authMiddleware)
geminiOAuth.use('/models', authMiddleware)
geminiOAuth.use('/save-models', authMiddleware)
geminiOAuth.use('/status', authMiddleware)
geminiOAuth.use('/revoke', authMiddleware)

// GET /api/gemini/oauth/auth-url
geminiOAuth.get('/auth-url', requirePermission('system:config:edit'), async (c) => {
  if (!c.env.GOOGLE_CLIENT_ID) {
    return fail(c, '服务端尚未配置 GOOGLE_CLIENT_ID', 400)
  }

  const user = c.get('user')!
  const nonce = crypto.randomUUID()
  const { codeVerifier, codeChallenge } = await generatePkcePair()
  const state = await signOAuthState(user.userId, nonce, getJwtSecret(c.env))

  // Store PKCE verifier in Workers KV (TTL 10 minutes) for automatic callback exchange
  await kvSetJson(c.env.CACHE, CACHE_KEYS.oauthPkce(nonce), { codeVerifier, userId: user.userId }, 600)

  const redirectUri = c.env.GOOGLE_REDIRECT_URI || 'http://localhost:8787/api/gemini/oauth/callback'
  const params = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: OAUTH_SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    state
  })

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  return ok(c, { authUrl, state, codeChallenge, codeVerifier })
})

// POST /api/gemini/oauth/callback (Manual submission fallback)
geminiOAuth.post('/callback', authMiddleware, requirePermission('system:config:edit'), async (c) => {
  const user = c.get('user')!
  const body = (await c.req.json().catch(() => ({}))) as { code?: string; codeVerifier?: string }
  if (!body.code?.trim()) return fail(c, '缺少授权码', 400)

  try {
    await exchangeCodeAndPersist(c.env, user.userId, body.code.trim(), body.codeVerifier ?? null)
    return ok(c, null, 'OAuth 授权成功')
  } catch (err) {
    return fail(c, err instanceof Error ? redactSecrets(err.message) : 'OAuth 授权失败', 500)
  }
})

// GET /api/gemini/oauth/status
geminiOAuth.get('/status', requirePermission('system:config:query'), async (c) => {
  const user = c.get('user')!
  const row = await c.env.DB.prepare(
    'SELECT email, name, picture, text_model, image_model, expires_at, enabled FROM gemini_oauth_config WHERE user_id = ?'
  )
    .bind(user.userId)
    .first<Record<string, unknown>>()

  if (!row || Number(row.enabled) !== 1) {
    return ok(c, { authorized: false })
  }

  return ok(c, {
    authorized: true,
    email: String(row.email ?? ''),
    name: String(row.name ?? ''),
    picture: String(row.picture ?? ''),
    textModel: String(row.text_model ?? ''),
    imageModel: String(row.image_model ?? ''),
    expiresAt: row.expires_at ? String(row.expires_at) : undefined
  })
})

// GET /api/gemini/oauth/models
geminiOAuth.get('/models', requirePermission('system:config:query'), async (c) => {
  const user = c.get('user')!
  const oauth = await getValidOAuthToken(c.env, user.userId)
  if (!oauth) return fail(c, '尚未完成 Google OAuth 授权', 400)

  let allModels: string[] = [
    'gemini-2.5-pro',
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'imagen-3.0-generate-002'
  ]

  try {
    const resp = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      headers: { Authorization: `Bearer ${oauth.accessToken}` },
      signal: AbortSignal.timeout(12_000)
    })
    if (resp.ok) {
      const data = (await resp.json()) as { models?: Array<{ name?: string }> }
      if (data.models && data.models.length > 0) {
        allModels = data.models
          .map((m) => (m.name || '').replace(/^models\//, ''))
          .filter(Boolean)
      }
    }
  } catch {
    // Use fallback model list
  }

  return ok(c, {
    text: allModels.filter((m) => m.includes('gemini') && !m.includes('imagen')),
    image: allModels.filter((m) => m.includes('imagen') || m.includes('image')),
    all: allModels
  })
})

// POST /api/gemini/oauth/save-models
geminiOAuth.post('/save-models', requirePermission('system:config:edit'), async (c) => {
  const user = c.get('user')!
  const body = (await c.req.json().catch(() => ({}))) as { textModel?: string; imageModel?: string }
  const modelPattern = /^[A-Za-z0-9._:-]{1,120}$/
  const textModel = body.textModel?.trim() || null
  const imageModel = body.imageModel?.trim() || null

  if ((textModel && !modelPattern.test(textModel)) || (imageModel && !modelPattern.test(imageModel))) {
    return fail(c, '模型标识格式不合法', 400)
  }

  await c.env.DB.prepare(
    `UPDATE gemini_oauth_config
     SET text_model = COALESCE(?, text_model),
         image_model = COALESCE(?, image_model),
         update_time = datetime('now')
     WHERE user_id = ?`
  )
    .bind(textModel, imageModel, user.userId)
    .run()

  return ok(c, null, 'OAuth 模型配置已保存')
})

// DELETE /api/gemini/oauth/revoke
geminiOAuth.delete('/revoke', requirePermission('system:config:edit'), async (c) => {
  const user = c.get('user')!
  const row = await c.env.DB.prepare('SELECT access_token FROM gemini_oauth_config WHERE user_id = ? LIMIT 1')
    .bind(user.userId)
    .first<{ access_token?: string }>()
  if (row?.access_token) {
    const accessToken = await decryptSecret(row.access_token, getEncryptionKey(c.env)).catch(() => '')
    if (accessToken) {
      await fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token: accessToken }),
        signal: AbortSignal.timeout(12_000)
      }).catch(() => {})
    }
  }

  await c.env.DB.prepare('DELETE FROM gemini_oauth_config WHERE user_id = ?').bind(user.userId).run()
  return ok(c, null, '已撤销 Google OAuth 授权')
})

export default geminiOAuth
