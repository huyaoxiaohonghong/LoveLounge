import { describe, it, expect, beforeAll } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import app from '../src/index'
import type { Bindings } from '../src/types/env'
import {
  decryptSecret,
  encryptSecret,
  generatePkcePair,
  getJwtSecret,
  hashPassword,
  redactSecrets,
  signOAuthState,
  toBase64Url,
  verifyJwt,
  verifyOAuthState,
  verifyPassword
} from '../src/lib/crypto'
import { CACHE_KEYS } from '../src/lib/cache'
import { signHumanPass } from '../src/lib/turnstile'
import { normalizeAndValidateUrl } from '../src/services/ai'
import { createResolveAssetUrl } from '../../../packages/ui/src/assetUrl'

// Lightweight in-memory D1 adapter backed by real Node 24 SQLite
function createSqliteD1(sqlite: DatabaseSync): D1Database {
  const makeStatement = (sql: string, bound: unknown[] = []) => ({
    bind(...values: unknown[]) {
      return makeStatement(sql, values)
    },
    async first<T = Record<string, unknown>>() {
      const stmt = sqlite.prepare(sql)
      const row = stmt.get(...(bound as any[]))
      return (row ?? null) as T | null
    },
    async all<T = Record<string, unknown>>() {
      const stmt = sqlite.prepare(sql)
      const results = stmt.all(...(bound as any[]))
      return {
        results: results as T[],
        success: true,
        meta: { duration: 0, changes: 0, last_row_id: 0, served_by: 'test', size_after: 0, rows_read: results.length, rows_written: 0 }
      }
    },
    async run() {
      const stmt = sqlite.prepare(sql)
      const info = stmt.run(...(bound as any[]))
      return {
        results: [],
        success: true,
        meta: {
          duration: 0,
          changes: Number(info.changes ?? 0),
          last_row_id: Number(info.lastInsertRowid ?? 0),
          served_by: 'test',
          size_after: 0,
          rows_read: 0,
          rows_written: Number(info.changes ?? 0)
        }
      }
    }
  })

  return {
    prepare(sql: string) {
      return makeStatement(sql) as unknown as D1PreparedStatement
    },
    async batch(statements: D1PreparedStatement[]) {
      const out = []
      for (const s of statements) {
        out.push(await s.run())
      }
      return out
    },
    async exec(sql: string) {
      sqlite.exec(sql)
      return { count: 1, duration: 0 }
    },
    dump: async () => new ArrayBuffer(0)
  } as unknown as D1Database
}

function createMemoryKV(): KVNamespace {
  const store = new Map<string, string>()
  return {
    async get(key: string, type?: string) {
      const raw = store.get(key)
      if (raw === undefined) return null
      return type === 'json' ? JSON.parse(raw) : raw
    },
    async put(key: string, value: string, options?: KVNamespacePutOptions) {
      if (options?.expirationTtl !== undefined && options.expirationTtl < 60) {
        throw new Error(`KV PUT failed: expirationTtl must be >= 60, got ${options.expirationTtl}`)
      }
      store.set(key, String(value))
    },
    async delete(key: string) {
      store.delete(key)
    }
  } as unknown as KVNamespace
}

function createMemoryR2(): R2Bucket {
  const objects = new Map<string, { body: Uint8Array; contentType: string; etag: string }>()
  return {
    async put(key: string, value: ArrayBuffer | Uint8Array | string, options?: R2PutOptions) {
      const body =
        value instanceof Uint8Array
          ? value
          : typeof value === 'string'
            ? new TextEncoder().encode(value)
            : new Uint8Array(value)
      const contentType =
        (options?.httpMetadata && !(options.httpMetadata instanceof Headers)
          ? options.httpMetadata.contentType
          : undefined) || 'application/octet-stream'
      const etag = `"etag-${key.length}-${body.byteLength}"`
      objects.set(key, { body, contentType, etag })
      return { key, size: body.byteLength, etag, httpEtag: etag } as unknown as R2Object
    },
    async get(key: string) {
      const item = objects.get(key)
      if (!item) return null
      return {
        key,
        size: item.body.byteLength,
        httpEtag: item.etag,
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(item.body)
            controller.close()
          }
        }),
        writeHttpMetadata(headers: Headers) {
          headers.set('content-type', item.contentType)
        }
      } as unknown as R2ObjectBody
    },
    async delete(key: string) {
      objects.delete(key)
    }
  } as unknown as R2Bucket
}

describe('LoveLounge Cloudflare Workers API (D1 + KV + R2)', () => {
  let env: Bindings
  let adminToken: string
  let regularUserToken: string
  let createdCardId: number
  let createdCocktailId: number
  let uploadedFileId: number
  let uploadedFileUrl: string

  beforeAll(() => {
    const sqlite = new DatabaseSync(':memory:')
    const initSql = readFileSync(resolve(__dirname, '../migrations/0001_init.sql'), 'utf-8')
    const enhanceSql = readFileSync(resolve(__dirname, '../migrations/0002_enhancements.sql'), 'utf-8')
    const seedSql = readFileSync(resolve(__dirname, '../migrations/seed.sql'), 'utf-8')
    const curatedSql = readFileSync(resolve(__dirname, '../migrations/0003_curated_collection.sql'), 'utf-8')
    const indexesSql = readFileSync(resolve(__dirname, '../migrations/0005_indexes.sql'), 'utf-8')
    sqlite.exec(initSql)
    sqlite.exec(enhanceSql)
    sqlite.exec(seedSql)
    sqlite.exec(curatedSql)
    sqlite.exec(indexesSql)

    env = {
      DB: createSqliteD1(sqlite),
      CACHE: createMemoryKV(),
      BUCKET: createMemoryR2(),
      JWT_SECRET: 'test-jwt-secret-key-at-least-32-chars-long',
      ENCRYPTION_KEY: 'test-aes-gcm-secret-key-at-least-32-chars',
      CORS_ORIGIN: '*'
    }
  })

  const req = (path: string, init?: RequestInit) =>
    app.fetch(new Request(`http://localhost${path}`, init), env)

  const buildRealisticTrail = (targetX: number, durationMs = 740) => {
    const steps = 26
    const trail = [{ x: 0, y: 0, t: 0 }]
    let elapsed = 0
    for (let i = 1; i <= steps; i++) {
      const p = i / steps
      const eased = 1 - Math.pow(1 - p, 2.5)
      const wobble = Math.sin(p * Math.PI * 3) * (1 - p) * 1.4
      const x = Number(Math.min(320, Math.max(0, targetX * eased + wobble)).toFixed(2))
      const y = Number((Math.sin(p * 8.1) * 2.2 + Math.cos(p * 16.5) * 0.8).toFixed(2))
      const dtWeight = p < 0.2 || p > 0.8 ? 1.45 : 0.72
      elapsed += Math.round((durationMs / steps) * dtWeight + ((i * 5) % 9))
      trail.push({ x, y, t: elapsed })
    }
    const finalX = Number(targetX.toFixed(2))
    trail[trail.length - 1] = {
      x: finalX,
      y: trail[trail.length - 1].y,
      t: trail[trail.length - 1].t + 32
    }
    return { x: finalX, durationMs: trail[trail.length - 1].t, trail }
  }

  const solveSliderCaptcha = async (targetEnv: Bindings = env, clientIp?: string): Promise<string> => {
    const headers: Record<string, string> = clientIp ? { 'CF-Connecting-IP': clientIp } : {}
    const capRes = await app.fetch(new Request('http://localhost/api/auth/captcha', { headers }), targetEnv)
    expect(capRes.status).toBe(200)
    const capBody = (await capRes.json()) as any
    const challenge = capBody.data
    const key = CACHE_KEYS.sliderCaptcha(challenge.captchaId)
    const stored = (await targetEnv.CACHE.get(key, 'json')) as any
    expect(stored?.targetX).toBeTypeOf('number')

    // Backdate createdAt to simulate natural human reaction time without delaying test suite
    await targetEnv.CACHE.put(key, JSON.stringify({ ...stored, createdAt: Date.now() - 600 }), {
      expirationTtl: 180
    })

    const { x, durationMs, trail } = buildRealisticTrail(stored.targetX)
    const verifyRes = await app.fetch(
      new Request('http://localhost/api/auth/captcha/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ captchaId: challenge.captchaId, x, durationMs, trail })
      }),
      targetEnv
    )
    expect(verifyRes.status).toBe(200)
    const verifyBody = (await verifyRes.json()) as any
    return verifyBody.data.captchaToken as string
  }

  it('verifies Web Crypto primitives (PBKDF2, AES-GCM, PKCE, HMAC OAuth state)', async () => {
    const hashed = await hashPassword('MySecretPass!')
    expect(await verifyPassword('MySecretPass!', hashed)).toBe(true)
    expect(await verifyPassword('WrongPass', hashed)).toBe(false)

    const enc = await encryptSecret('sk-test-123456', env.ENCRYPTION_KEY!)
    expect(enc.startsWith('v1:')).toBe(true)
    expect(await decryptSecret(enc, env.ENCRYPTION_KEY!)).toBe('sk-test-123456')

    const pkce = await generatePkcePair()
    expect(pkce.codeVerifier.length).toBeGreaterThan(30)
    expect(pkce.codeChallenge.length).toBeGreaterThan(30)

    const state = await signOAuthState(1, 'nonce-1', env.JWT_SECRET!)
    const verified = await verifyOAuthState(state, env.JWT_SECRET!)
    expect(verified).toEqual({ userId: 1, nonce: 'nonce-1' })
  })

  it('returns healthy bindings on GET /api/health', async () => {
    const res = await req('/api/health')
    expect(res.status).toBe(200)
    const body = (await res.json()) as any
    expect(body.code).toBe(200)
    expect(body.data.runtime).toBe('edge')
    expect(body.data.bindings).toEqual({ d1: 'ok', kv: true, r2: true })
  })

  it('logs in seeded admin user and stores session in KV', async () => {
    const captchaToken = await solveSliderCaptcha()
    const res = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123', captchaToken })
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as any
    expect(body.code).toBe(200)
    expect(body.data.token).toBeTruthy()
    adminToken = body.data.token

    const infoRes = await req('/api/auth/info', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    const info = (await infoRes.json()) as any
    expect(info.data.username).toBe('admin')
    expect(info.data.roles).toContain('admin')
    expect(info.data.menus.length).toBeGreaterThan(0)
  })

  it('supports Love Card CRUD, KV Galaxy cache, and enforces ownership (anti-IDOR)', async () => {
    // Create a card as admin
    const createRes = await req('/api/love-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        recipientName: '月光',
        content: '在 Cloudflare 的边缘节点上也想念你',
        cardStyle: 'romantic',
        backgroundColor: '#FF6B9D'
      })
    })
    const created = (await createRes.json()) as any
    expect(created.code).toBe(200)
    createdCardId = created.data.id

    // Create a regular user and try to edit admin's card -> MUST fail with 403!
    await req('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ username: 'alice', password: 'password123', nickname: 'Alice', roleIds: [2] })
    })
    const aliceCaptcha = await solveSliderCaptcha()
    const aliceLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'password123', captchaToken: aliceCaptcha })
    })
    regularUserToken = ((await aliceLogin.json()) as any).data.token

    const idorAttempt = await req(`/api/love-cards/${createdCardId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${regularUserToken}` },
      body: JSON.stringify({ content: 'tampered' })
    })
    expect(idorAttempt.status).toBe(403)

    // Galaxy endpoint returns cached cards
    const galaxyRes = await req('/api/love-cards/galaxy', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    const galaxy = (await galaxyRes.json()) as any
    expect(galaxy.data.some((c: any) => c.id === createdCardId)).toBe(true)
  })

  it('supports Cocktail bases/ingredients (KV cached) and creation CRUD', async () => {
    const basesRes = await req('/api/cocktail/bases', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    const bases = (await basesRes.json()) as any
    expect(bases.data.length).toBe(6)

    const createRes = await req('/api/cocktail/creations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: '云端玫瑰',
        description: '清甜金酒与青柠的浪漫邂逅',
        baseId: 1,
        ingredients: [{ id: 1, amount: 30, unit: 'ml' }]
      })
    })
    const created = (await createRes.json()) as any
    expect(created.code).toBe(200)
    createdCocktailId = created.data.id

    const detailRes = await req(`/api/cocktail/creations/${createdCocktailId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    const detail = (await detailRes.json()) as any
    expect(detail.data.baseName).toBe('金酒')
    expect(detail.data.ingredients[0].name).toBe('青柠汁')
  })

  it('uploads file to R2, proxies it via /api/r2/*, reports stats, and deletes from R2', async () => {
    const form = new FormData()
    form.append('file', new File([new Uint8Array([137, 80, 78, 71])], 'rose.png', { type: 'image/png' }))

    const upRes = await req('/api/files/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: form
    })
    const uploaded = (await upRes.json()) as any
    expect(uploaded.code).toBe(200)
    expect(uploaded.data.storageType).toBe('r2')
    uploadedFileId = uploaded.data.id
    uploadedFileUrl = uploaded.data.url

    // Verify public R2 proxy serves bytes with security headers and supports 304 ETag
    const proxyRes = await req(uploadedFileUrl)
    expect(proxyRes.status).toBe(200)
    expect(proxyRes.headers.get('content-type')).toBe('image/png')
    expect(proxyRes.headers.get('x-content-type-options')).toBe('nosniff')
    expect(proxyRes.headers.get('content-security-policy')).toContain('sandbox')
    const etag = proxyRes.headers.get('etag')
    expect(etag).toBeTruthy()
    const cachedRes = await req(uploadedFileUrl, { headers: { 'If-None-Match': etag! } })
    expect(cachedRes.status).toBe(304)

    // Verify stats
    const statsRes = await req('/api/files/stats', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    const stats = (await statsRes.json()) as any
    expect(stats.data.r2Files).toBe(1)

    // Delete file & verify R2 proxy returns 404
    const delRes = await req(`/api/files/${uploadedFileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    expect(delRes.status).toBe(200)
    const afterDel = await req(uploadedFileUrl)
    expect(afterDel.status).toBe(404)
  })

  it('encrypts AI config keys with AES-GCM, serves real system config/dict/logs, and enforces KV logout', async () => {
    await req('/api/system/ai-config/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        type: 'text',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: 'sk-super-secret-value-9999',
        model: 'gpt-4o-mini'
      })
    })

    const cfgRes = await req('/api/system/ai-config', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    const cfg = (await cfgRes.json()) as any
    expect(cfg.data.text.apiKey).toBe('sk-s***9999')

    // System configs & audit logs are real D1 records
    const logsRes = await req('/api/system/logs', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    const logs = (await logsRes.json()) as any
    expect(logs.data.total).toBeGreaterThan(0)

    // Logout immediately invalidates token via Workers KV
    const logoutRes = await req('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${regularUserToken}` }
    })
    expect(logoutRes.status).toBe(200)

    const afterLogout = await req('/api/auth/info', {
      headers: { Authorization: `Bearer ${regularUserToken}` }
    })
    expect(afterLogout.status).toBe(401)
  })

  it('serves zero-auth public portal overview, redacts anonymous authors, hides private cards, and rate-limits likes', async () => {
    // Create a private draft card (status = 0) to verify it NEVER appears on public portal
    const privateRes = await req('/api/love-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        recipientName: '私密草稿',
        content: '不应出现在公开门户的私密内容',
        status: 0
      })
    })
    const privateId = ((await privateRes.json()) as any).data.id

    // Public portal requires NO Authorization header
    const portalRes = await req('/api/public/portal')
    expect(portalRes.status).toBe(200)
    const portal = (await portalRes.json()) as any
    expect(portal.code).toBe(200)
    expect(portal.data.site.name).toBe('LoveLounge')
    expect(portal.data.bases.length).toBe(6)
    expect(portal.data.loveCards.length).toBeGreaterThanOrEqual(3)
    expect(portal.data.cocktails.length).toBeGreaterThanOrEqual(2)

    // Private card must NOT be exposed
    expect(portal.data.loveCards.some((c: any) => c.id === privateId)).toBe(false)

    // Anonymous seeded card #3 must redact senderName and never expose userId
    const anonCard = portal.data.loveCards.find((c: any) => c.id === 3)
    expect(anonCard).toBeTruthy()
    expect(anonCard.senderName).toBe('匿名旅人')
    expect(anonCard.userId).toBeUndefined()

    // Public cocktails include hydrated baseName and ingredient names
    const firstCocktail = portal.data.cocktails.find((c: any) => c.id === 1)
    expect(firstCocktail.baseName).toBe('金酒')
    expect(firstCocktail.ingredients[0].name).toBe('青柠汁')

    // Public like increments count and rejects immediate duplicate from same IP
    const likeRes = await req('/api/public/love-cards/1/like', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '203.0.113.10' }
    })
    expect(likeRes.status).toBe(200)
    const likeBody = (await likeRes.json()) as any
    expect(likeBody.data.likeCount).toBeGreaterThan(128)

    const dupLikeRes = await req('/api/public/love-cards/1/like', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '203.0.113.10' }
    })
    expect(dupLikeRes.status).toBe(429)

    // Public like on private card returns 404
    const privateLikeRes = await req(`/api/public/love-cards/${privateId}/like`, {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '203.0.113.11' }
    })
    expect(privateLikeRes.status).toBe(404)

    // Public cocktail like + view
    const cocktailLikeRes = await req('/api/public/cocktails/1/like', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '203.0.113.12' }
    })
    expect(cocktailLikeRes.status).toBe(200)

    const viewRes = await req('/api/public/cocktails/1/view', { method: 'POST' })
    expect(viewRes.status).toBe(200)
  })

  it('supports zero-login guest love card submission, honeypot guard, moderation workflow, overview KPIs, role revocation, and login throttling', async () => {
    // 1. Honeypot bot attempt is rejected
    const botRes = await req('/api/public/love-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.10' },
      body: JSON.stringify({
        content: '这是一条机器人垃圾测试内容',
        website: 'https://spam.example'
      })
    })
    expect(botRes.status).toBe(400)

    // 2. Legitimate guest submission in default auto-approve mode -> live immediately
    const guestRes = await req('/api/public/love-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.20' },
      body: JSON.stringify({
        recipientName: '今晚的星辰',
        content: '愿我们在这片星空酒馆里永远保持心动。',
        cardStyle: 'romantic',
        backgroundColor: '#E86A92',
        guestName: '微醺过客'
      })
    })
    expect(guestRes.status).toBe(200)
    const guestBody = (await guestRes.json()) as any
    expect(guestBody.data.published).toBe(true)
    expect(guestBody.data.card.senderName).toBe('微醺过客')

    const portalAfterGuest = (await (await req('/api/public/portal')).json()) as any
    expect(portalAfterGuest.data.loveCards.some((c: any) => c.id === guestBody.data.id)).toBe(true)

    // 3. Switch to moderation mode (public_card_auto_approve = 0) -> submitted card becomes status=2 (pending)
    await req('/api/system/configs/public_card_auto_approve', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ configValue: '0' })
    })

    const pendingRes = await req('/api/public/love-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.20' },
      body: JSON.stringify({
        recipientName: '策展审核测试',
        content: '等待策展人审核通过后点亮的秘密情书。',
        isAnonymous: 1
      })
    })
    expect(pendingRes.status).toBe(200)
    const pendingBody = (await pendingRes.json()) as any
    expect(pendingBody.data.published).toBe(false)
    expect(pendingBody.data.status).toBe(2)

    // Hidden from public portal while pending
    const portalWhilePending = (await (await req('/api/public/portal')).json()) as any
    expect(portalWhilePending.data.loveCards.some((c: any) => c.id === pendingBody.data.id)).toBe(false)

    // Admin sees pending public card globally & approves it
    const adminPendingList = (await (
      await req('/api/love-cards?source=public&status=2', {
        headers: { Authorization: `Bearer ${adminToken}` }
      })
    ).json()) as any
    expect(adminPendingList.data.records.some((c: any) => c.id === pendingBody.data.id)).toBe(true)

    const approveRes = await req(`/api/love-cards/${pendingBody.data.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 1 })
    })
    expect(approveRes.status).toBe(200)

    const portalAfterApprove = (await (await req('/api/public/portal')).json()) as any
    const approvedCard = portalAfterApprove.data.loveCards.find((c: any) => c.id === pendingBody.data.id)
    expect(approvedCard).toBeTruthy()
    expect(approvedCard.senderName).toBe('匿名旅人')

    // 4. Rate limit kicks in after 3 guest submissions from same IP
    await req('/api/public/love-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.20' },
      body: JSON.stringify({ content: '第三次投递来自同一个访客的星河来信。' })
    })
    const fourthRes = await req('/api/public/love-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.20' },
      body: JSON.stringify({ content: '第四次投递应该被限流拦截。' })
    })
    expect(fourthRes.status).toBe(429)

    // 5. Cocktail status toggle works & updates public portal
    const hideCocktailRes = await req(`/api/cocktail/creations/${createdCocktailId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 0 })
    })
    expect(hideCocktailRes.status).toBe(200)
    const portalAfterHide = (await (await req('/api/public/portal')).json()) as any
    expect(portalAfterHide.data.cocktails.some((c: any) => c.id === createdCocktailId)).toBe(false)

    // 6. Admin operational dashboard overview returns live metrics
    const overviewRes = await req('/api/system/overview', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    expect(overviewRes.status).toBe(200)
    const overview = (await overviewRes.json()) as any
    expect(overview.data.loveCards.publicSubmitted).toBeGreaterThanOrEqual(3)
    expect(overview.data.cocktails.hidden).toBeGreaterThanOrEqual(1)
    expect(overview.data.users.total).toBeGreaterThanOrEqual(2)

    // 7. Updating role menus immediately revokes active sessions of users with that role
    const aliceReLoginCaptcha = await solveSliderCaptcha(env, '198.51.100.30')
    const aliceReLogin = (await (
      await req('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.30' },
        body: JSON.stringify({ username: 'alice', password: 'password123', captchaToken: aliceReLoginCaptcha })
      })
    ).json()) as any
    const freshAliceToken = aliceReLogin.data.token
    await req('/api/roles/2/menus', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ menuIds: [1, 2, 21] })
    })
    const aliceAfterRoleEdit = await req('/api/auth/info', {
      headers: { Authorization: `Bearer ${freshAliceToken}` }
    })
    expect(aliceAfterRoleEdit.status).toBe(401)

    // 8. Login brute-force throttling triggers 429 after 10 failures
    for (let i = 0; i < 10; i++) {
      const failCaptcha = await solveSliderCaptcha(env, '198.51.100.99')
      const failLogin = await req('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.99' },
        body: JSON.stringify({ username: 'admin', password: 'wrong-password', captchaToken: failCaptcha })
      })
      expect(failLogin.status).toBe(401)
    }
    const lockedCaptcha = await solveSliderCaptcha(env, '198.51.100.99')
    const lockedLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.99' },
      body: JSON.stringify({ username: 'admin', password: 'admin123', captchaToken: lockedCaptcha })
    })
    expect(lockedLogin.status).toBe(429)
  })

  it('hydrates curated Love-Card x Cocktail bidirectional pairing, clears loveCardId on null, and matches moods via /api/public/mood-match', async () => {
    // Portal includes 12+ curated love cards and 8+ cocktails covering all 6 spirit bases
    const portal = (await (await req('/api/public/portal')).json()) as any
    expect(portal.data.loveCards.length).toBeGreaterThanOrEqual(12)
    expect(portal.data.cocktails.length).toBeGreaterThanOrEqual(8)

    // Bidirectional pairing: cocktail #4 (琥珀旧梦) <-> card #5 (月光收藏家)
    const amberDrink = portal.data.cocktails.find((d: any) => d.id === 4)
    expect(amberDrink?.pairedCard?.id).toBe(5)
    const moonCard = portal.data.loveCards.find((c: any) => c.id === 5)
    expect(moonCard?.pairedCocktail?.id).toBe(4)

    // Anonymous paired card (#9 paired with cocktail #6) MUST still redact senderName
    const brandyDrink = portal.data.cocktails.find((d: any) => d.id === 6)
    expect(brandyDrink?.pairedCard?.id).toBe(9)
    expect(brandyDrink?.pairedCard?.senderName).toBe('匿名旅人')

    // Zero-auth Mood Matcher returns ranked cocktail + companion card + bartender note
    const matchRes = await req('/api/public/mood-match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mood: 'nostalgic', flavor: 'rich', strength: 'strong' })
    })
    expect(matchRes.status).toBe(200)
    const matchBody = (await matchRes.json()) as any
    expect(matchBody.data.cocktail).toBeTruthy()
    expect(matchBody.data.loveCard).toBeTruthy()
    expect(matchBody.data.matchScore).toBeGreaterThanOrEqual(80)
    expect(matchBody.data.bartenderNote.length).toBeGreaterThan(10)

    // Explicitly clearing loveCardId with null removes the link cleanly
    const unlinkRes = await req('/api/cocktail/creations/1', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ loveCardId: null })
    })
    expect(unlinkRes.status).toBe(200)
    const detailAfterUnlink = (await (
      await req('/api/cocktail/creations/1', {
        headers: { Authorization: `Bearer ${adminToken}` }
      })
    ).json()) as any
    expect(detailAfterUnlink.data.loveCardId).toBeNull()
  }, 15_000)

  it('supports spirit base & ingredient CRUD with reference protection and returns 7-day dashboard analytics', async () => {
    // Referenced base #1 cannot be deleted
    const delReferenced = await req('/api/cocktail/bases/1', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    expect(delReferenced.status).toBe(400)

    // Create -> update -> delete a custom spirit base
    const createBase = await req('/api/cocktail/bases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: '梅子酒',
        nameEn: 'Umeshu',
        type: 'umeshu',
        description: '酸甜微醺的日式青梅利口酒',
        color: '#E6B87D',
        alcoholContent: 14,
        sort: 20
      })
    })
    expect(createBase.status).toBe(200)
    const baseId = ((await createBase.json()) as any).data.id

    const updBase = await req(`/api/cocktail/bases/${baseId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ alcoholContent: 15, status: 0 })
    })
    expect(updBase.status).toBe(200)

    const allBases = (await (
      await req('/api/cocktail/bases?includeAll=1', {
        headers: { Authorization: `Bearer ${adminToken}` }
      })
    ).json()) as any
    expect(allBases.data.some((b: any) => b.id === baseId && b.status === 0)).toBe(true)

    const delBase = await req(`/api/cocktail/bases/${baseId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    expect(delBase.status).toBe(200)

    // Create -> update -> delete an ingredient
    const createIng = await req('/api/cocktail/ingredients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: '接骨木花糖浆',
        nameEn: 'Elderflower Syrup',
        type: 'syrup',
        color: '#FDE68A',
        sort: 40
      })
    })
    expect(createIng.status).toBe(200)
    const ingId = ((await createIng.json()) as any).data.id

    const delIng = await req(`/api/cocktail/ingredients/${ingId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    expect(delIng.status).toBe(200)

    // Dashboard overview returns 7-day trend & spirit base distribution
    const overview = (await (
      await req('/api/system/overview', {
        headers: { Authorization: `Bearer ${adminToken}` }
      })
    ).json()) as any
    expect(overview.data.trend.length).toBe(7)
    expect(overview.data.baseDistribution.length).toBe(6)
    expect(overview.data.baseDistribution.reduce((s: number, b: any) => s + b.count, 0)).toBeGreaterThanOrEqual(8)
  })

  it('enforces canonical Cloudflare Turnstile siteverify on entry gate, love-card submit, and admin login with replay rejection', async () => {
    const turnstileEnv: Bindings = {
      ...env,
      APP_ENV: 'production',
      TURNSTILE_SITEKEY: '0x4AAAAAAGbOsiCGhAzgRoKC',
      TURNSTILE_SECRET: 'test-turnstile-secret-value',
      TURNSTILE_HOSTNAMES:
        'chengduxiaotiantian.cyou,admin.chengduxiaotiantian.cyou,lovelounge-web.pages.dev,lovelounge-admin.pages.dev',
      TURNSTILE_WEB_HOSTNAMES: 'chengduxiaotiantian.cyou,lovelounge-web.pages.dev',
      TURNSTILE_ADMIN_HOSTNAMES: 'admin.chengduxiaotiantian.cyou,lovelounge-admin.pages.dev'
    }

    const usedTokens = new Set<string>()
    const origFetch = globalThis.fetch
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        const params = new URLSearchParams(String(init?.body ?? ''))
        const token = params.get('response') || ''
        if (token === 'network-fail-token') {
          throw new Error('simulated siteverify outage')
        }
        if (usedTokens.has(token)) {
          return new Response(
            JSON.stringify({ success: false, 'error-codes': ['timeout-or-duplicate'] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        }
        const map: Record<string, { action: string; hostname: string }> = {
          'valid-web-entry': { action: 'web_entry', hostname: 'chengduxiaotiantian.cyou' },
          'valid-admin-entry': { action: 'admin_entry', hostname: 'admin.chengduxiaotiantian.cyou' },
          'valid-submit-letter': { action: 'submit_letter', hostname: 'chengduxiaotiantian.cyou' },
          'valid-admin-login': { action: 'admin_login', hostname: 'admin.chengduxiaotiantian.cyou' },
          'wrong-action-token': { action: 'web_entry', hostname: 'admin.chengduxiaotiantian.cyou' },
          'localhost-in-prod-token': { action: 'web_entry', hostname: 'localhost' },
          'cross-domain-token': { action: 'admin_entry', hostname: 'chengduxiaotiantian.cyou' }
        }
        const matched = map[token]
        if (!matched) {
          return new Response(
            JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        }
        usedTokens.add(token)
        return new Response(
          JSON.stringify({ success: true, action: matched.action, hostname: matched.hostname }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      return origFetch(input, init)
    }) as typeof fetch

    try {
      // 1. Unverified visitor gets enabled=true, verified=false
      const statusBefore = await app.fetch(
        new Request('https://chengduxiaotiantian.cyou/api/public/turnstile/status?scope=web'),
        turnstileEnv
      )
      expect(statusBefore.status).toBe(200)
      const beforeJson = (await statusBefore.json()) as any
      expect(beforeJson.data.enabled).toBe(true)
      expect(beforeJson.data.verified).toBe(false)
      expect(beforeJson.data.sitekey).toBe('0x4AAAAAAGbOsiCGhAzgRoKC')

      // 2. Rejects localhost hostname in production, wrong action, cross-domain scope, and network failure (fail-closed)
      for (const badToken of ['localhost-in-prod-token', 'network-fail-token', 'invalid-dummy']) {
        const res = await app.fetch(
          new Request('https://chengduxiaotiantian.cyou/api/public/turnstile/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scope: 'web', 'cf-turnstile-response': badToken })
          }),
          turnstileEnv
        )
        expect(res.status).toBe(403)
      }

      const crossDomainAdmin = await app.fetch(
        new Request('https://admin.chengduxiaotiantian.cyou/api/public/turnstile/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope: 'admin', 'cf-turnstile-response': 'cross-domain-token' })
        }),
        turnstileEnv
      )
      expect(crossDomainAdmin.status).toBe(403)

      // 3. Valid web_entry token succeeds once, issues HttpOnly Secure cookie, and replay is rejected
      const okVerify = await app.fetch(
        new Request('https://chengduxiaotiantian.cyou/api/public/turnstile/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope: 'web', 'cf-turnstile-response': 'valid-web-entry' })
        }),
        turnstileEnv
      )
      expect(okVerify.status).toBe(200)
      const setCookie = okVerify.headers.get('set-cookie') || ''
      expect(setCookie).toContain('ll_human_pass=')
      expect(setCookie).toContain('HttpOnly')
      expect(setCookie).toContain('Secure')

      const replayVerify = await app.fetch(
        new Request('https://chengduxiaotiantian.cyou/api/public/turnstile/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope: 'web', 'cf-turnstile-response': 'valid-web-entry' })
        }),
        turnstileEnv
      )
      expect(replayVerify.status).toBe(403)

      // 4. Signed cookie authorizes subsequent status check for same scope & host, not wrong scope
      const cookiePair = setCookie.split(';')[0]
      const statusAfter = await app.fetch(
        new Request('https://chengduxiaotiantian.cyou/api/public/turnstile/status?scope=web', {
          headers: { Cookie: cookiePair }
        }),
        turnstileEnv
      )
      expect(((await statusAfter.json()) as any).data.verified).toBe(true)

      const wrongScopeStatus = await app.fetch(
        new Request('https://chengduxiaotiantian.cyou/api/public/turnstile/status?scope=admin', {
          headers: { Cookie: cookiePair }
        }),
        turnstileEnv
      )
      expect(((await wrongScopeStatus.json()) as any).data.verified).toBe(false)

      // 5. Gated public love card submit requires valid submit_letter token
      const badSubmit = await app.fetch(
        new Request('https://chengduxiaotiantian.cyou/api/public/love-cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.55' },
          body: JSON.stringify({
            recipientName: '月光',
            content: '没有通过 Turnstile 的投递会被拦截。'
          })
        }),
        turnstileEnv
      )
      expect(badSubmit.status).toBe(403)

      const okSubmit = await app.fetch(
        new Request('https://chengduxiaotiantian.cyou/api/public/love-cards', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.55' },
          body: JSON.stringify({
            recipientName: '月光',
            content: '通过 Turnstile 校验的星空信笺能够安全点亮。',
            'cf-turnstile-response': 'valid-submit-letter'
          })
        }),
        turnstileEnv
      )
      expect(okSubmit.status).toBe(200)

      // 6. Gated admin login requires valid admin_login token and rejects replay
      const badLoginCaptcha = await solveSliderCaptcha(turnstileEnv, '203.0.113.56')
      const badLogin = await app.fetch(
        new Request('https://admin.chengduxiaotiantian.cyou/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.56' },
          body: JSON.stringify({
            username: 'admin',
            password: 'admin123',
            captchaToken: badLoginCaptcha,
            'cf-turnstile-response': 'wrong-action-token'
          })
        }),
        turnstileEnv
      )
      expect(badLogin.status).toBe(403)

      const okLoginCaptcha = await solveSliderCaptcha(turnstileEnv, '203.0.113.56')
      const okLogin = await app.fetch(
        new Request('https://admin.chengduxiaotiantian.cyou/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.56' },
          body: JSON.stringify({
            username: 'admin',
            password: 'admin123',
            captchaToken: okLoginCaptcha,
            'cf-turnstile-response': 'valid-admin-login'
          })
        }),
        turnstileEnv
      )
      expect(okLogin.status).toBe(200)

      const replayLoginCaptcha = await solveSliderCaptcha(turnstileEnv, '203.0.113.56')
      const replayLogin = await app.fetch(
        new Request('https://admin.chengduxiaotiantian.cyou/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.56' },
          body: JSON.stringify({
            username: 'admin',
            password: 'admin123',
            captchaToken: replayLoginCaptcha,
            'cf-turnstile-response': 'valid-admin-login'
          })
        }),
        turnstileEnv
      )
      expect(replayLogin.status).toBe(403)
    } finally {
      globalThis.fetch = origFetch
    }
  })

  it('enforces P0 security & stability regressions (KV TTL >= 60, IDOR, MIME, NaN bypass, SSRF, cookie session & role revocation)', async () => {
    // 1. Public view endpoints & malformed Cookie header never throw HTTP 500
    const viewCardRes = await req('/api/public/love-cards/1/view', { method: 'POST' })
    expect(viewCardRes.status).toBe(200)
    const viewCocktailRes = await req('/api/public/cocktails/1/view', { method: 'POST' })
    expect(viewCocktailRes.status).toBe(200)
    const malformedCookieRes = await req('/api/public/turnstile/status', {
      headers: { Cookie: 'll_human_pass=%E0%A4%A' }
    })
    expect(malformedCookieRes.status).toBe(200)

    // 2. HttpOnly ll_admin_session cookie issued on login works without Authorization header
    const cookieCaptcha = await solveSliderCaptcha()
    const adminCookieLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'admin',
        password: 'admin123',
        rememberMe: true,
        captchaToken: cookieCaptcha
      })
    })
    expect(adminCookieLogin.status).toBe(200)
    const setCookieHeader = adminCookieLogin.headers.get('set-cookie') || ''
    expect(setCookieHeader).toContain('ll_admin_session=')
    expect(setCookieHeader).toContain('HttpOnly')
    const cookieTokenMatch = setCookieHeader.match(/ll_admin_session=([^;]+)/)
    const cookieMeRes = await req('/api/auth/info', {
      headers: { Cookie: `ll_admin_session=${cookieTokenMatch?.[1]}` }
    })
    expect(cookieMeRes.status).toBe(200)

    // 3. Restore regular role (role_id=2) full seeded menus and create isolated regular user 'bob_audit'
    await req('/api/roles/2/menus', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ menuIds: [1, 2, 21, 22, 23, 24, 3, 31, 32, 33, 34, 37, 371, 372] })
    })
    const createBob = await req('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ username: 'bob_audit', password: 'password123', nickname: 'Bob', roleIds: [2] })
    })
    const bobId = ((await createBob.json()) as any).data.id
    const bobCaptcha = await solveSliderCaptcha()
    const bobLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'bob_audit', password: 'password123', captchaToken: bobCaptcha })
    })
    const bobToken = ((await bobLogin.json()) as any).data.token

    // 4. Upload a real PNG as admin; verify bob cannot list/read/delete it (IDOR protection)
    const pngForm = new FormData()
    pngForm.append('file', new File([new Uint8Array([137, 80, 78, 71, 13, 10])], 'admin-secret.png', { type: 'image/png' }))
    const adminUpRes = await req('/api/files/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: pngForm
    })
    expect(adminUpRes.status).toBe(200)
    const adminFileId = ((await adminUpRes.json()) as any).data.id

    const bobFilesList = await req('/api/files', { headers: { Authorization: `Bearer ${bobToken}` } })
    expect(((await bobFilesList.json()) as any).data.records).toHaveLength(0)

    const bobReadAdminFile = await req(`/api/files/${adminFileId}`, {
      headers: { Authorization: `Bearer ${bobToken}` }
    })
    expect(bobReadAdminFile.status).toBe(403)

    const bobDelAdminFile = await req(`/api/files/${adminFileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${bobToken}` }
    })
    expect(bobDelAdminFile.status).toBe(403)

    // 5. Reject SVG/HTML & spoofed magic bytes on file & avatar uploads
    const svgForm = new FormData()
    svgForm.append('file', new File(['<svg onload="alert(1)"></svg>'], 'xss.svg', { type: 'image/svg+xml' }))
    const svgRes = await req('/api/files/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: svgForm
    })
    expect(svgRes.status).toBe(400)

    const spoofPngForm = new FormData()
    spoofPngForm.append('file', new File(['<html>not png</html>'], 'fake.png', { type: 'image/png' }))
    const spoofAvatarRes = await req('/api/auth/avatar', {
      method: 'POST',
      headers: { Authorization: `Bearer ${bobToken}` },
      body: spoofPngForm
    })
    expect(spoofAvatarRes.status).toBe(400)

    // 6. Regular user cannot mutate global cocktail bases or ingredients
    const bobAddBase = await req('/api/cocktail/bases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bobToken}` },
      body: JSON.stringify({ name: '邪恶基酒', nameEn: 'Evil', type: 'spirit', description: 'x' })
    })
    expect(bobAddBase.status).toBe(403)

    // 7. Reject NaN/invalid status bypass attempts on super admin & admin role
    const badUserStatus = await req('/api/users/1/status', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'not-a-number' })
    })
    expect(badUserStatus.status).toBe(400)

    const badRoleStatus = await req('/api/roles/1/status', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({})
    })
    expect(badRoleStatus.status).toBe(400)

    // 8. Anonymous love card redacts senderNickname & userId for non-admin/non-owner
    const anonDetailRes = await req('/api/love-cards/3', {
      headers: { Authorization: `Bearer ${bobToken}` }
    })
    expect(anonDetailRes.status).toBe(200)
    const anonDetail = ((await anonDetailRes.json()) as any).data
    expect(anonDetail.senderNickname).toBe('匿名旅人')
    expect(anonDetail.userId).toBe(0)

    // 9. AI config SSRF & cross-origin saved-key exfiltration blocked
    const saveAiRes = await req('/api/system/ai-config/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        type: 'text',
        baseUrl: 'https://api.openai.com/v1',
        apiKey: 'sk-test-secret-123456',
        model: 'gpt-4o-mini'
      })
    })
    expect(saveAiRes.status).toBe(200)

    const exfilRes = await req('/api/system/ai-config/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        type: 'text',
        baseUrl: 'https://evil-collector.example/v1',
        apiKey: 'sk-***456'
      })
    })
    const exfilBody = (await exfilRes.json()) as any
    expect(exfilBody.data.success).toBe(false)
    expect(exfilBody.data.message).toContain('不能复用已保存密钥')

    const ssrfRes = await req('/api/system/ai-config/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        type: 'text',
        baseUrl: 'http://[::ffff:127.0.0.1]/v1',
        apiKey: 'sk-dummy'
      })
    })
    expect(((await ssrfRes.json()) as any).data.success).toBe(false)

    // 10. Updating a user's roles immediately revokes active sessions
    const roleUpdateRes = await req(`/api/users/${bobId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ roleIds: [] })
    })
    expect(roleUpdateRes.status).toBe(200)

    const revokedBobMe = await req('/api/auth/info', {
      headers: { Authorization: `Bearer ${bobToken}` }
    })
    expect(revokedBobMe.status).toBe(401)
  })

  it('enforces Wave 2 reliability regressions (escapeLike wildcard safety & love card deletion clears paired cocktail link)', async () => {
    // 1. Searching literal "%" should not match unrelated cards
    const wildcardSearch = await req('/api/love-cards?content=%25', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    expect(wildcardSearch.status).toBe(200)
    const wildcardBody = (await wildcardSearch.json()) as any
    expect(wildcardBody.data.records).toHaveLength(0)

    // 2. Deleting a paired love_card clears cocktail_creation.love_card_id
    const cardRes = await req('/api/love-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        recipientName: 'Wave2Target',
        content: '测试删除爱情卡同步清理配对字段',
        status: 1
      })
    })
    const cardId = ((await cardRes.json()) as any).data.id

    const drinkRes = await req('/api/cocktail/creations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: '解绑特调',
        description: '测试删除卡片后的关联清理',
        baseId: 1,
        ingredients: [{ id: 1, amount: 30, unit: 'ml' }],
        loveCardId: cardId,
        status: 1
      })
    })
    const drinkId = ((await drinkRes.json()) as any).data.id

    const delCard = await req(`/api/love-cards/${cardId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    expect(delCard.status).toBe(200)

    const drinkDetail = await req(`/api/cocktail/creations/${drinkId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    expect(drinkDetail.status).toBe(200)
    expect(((await drinkDetail.json()) as any).data.loveCardId).toBeNull()
  })

  it('enforces self-hosted slider jigsaw captcha verification, replay prevention, and IP throttling on /api/auth/login', async () => {
    const testIp = '198.51.100.77'

    // 1. Login without captchaToken is rejected with 403
    const noCaptchaLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': testIp },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    })
    expect(noCaptchaLogin.status).toBe(403)

    // 2. Fetch fresh slider challenge; response omits secret targetX
    const capRes = await req('/api/auth/captcha', { headers: { 'CF-Connecting-IP': testIp } })
    expect(capRes.status).toBe(200)
    expect(capRes.headers.get('cache-control')).toBe('no-store')
    const capBody = (await capRes.json()) as any
    expect(capBody.data.backgroundImage.startsWith('data:image/png;base64,')).toBe(true)
    expect(capBody.data.pieceImage.startsWith('data:image/png;base64,')).toBe(true)
    expect('targetX' in capBody.data).toBe(false)

    const challengeKey = CACHE_KEYS.sliderCaptcha(capBody.data.captchaId)
    const stored = (await env.CACHE.get(challengeKey, 'json')) as any
    const exactTrail = buildRealisticTrail(stored.targetX)

    // 3. Too-fast challenge reply (<180ms age) fails and consumes 1 attempt
    const fastVerify = await req('/api/auth/captcha/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': testIp },
      body: JSON.stringify({ captchaId: capBody.data.captchaId, ...exactTrail })
    })
    expect(fastVerify.status).toBe(400)
    const fastBody = (await fastVerify.json()) as any
    expect(fastBody.data.attemptsLeft).toBe(2)
    expect(fastBody.data.needRefresh).toBe(false)

    // Backdate createdAt to bypass age gate and test wrong alignment 2 more times -> triggers needRefresh
    const afterAttempt1 = (await env.CACHE.get(challengeKey, 'json')) as any
    await env.CACHE.put(
      challengeKey,
      JSON.stringify({ ...afterAttempt1, createdAt: Date.now() - 800 }),
      { expirationTtl: 180 }
    )

    const wrongTrail = buildRealisticTrail(stored.targetX + 24)
    const miss2 = await req('/api/auth/captcha/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': testIp },
      body: JSON.stringify({ captchaId: capBody.data.captchaId, ...wrongTrail })
    })
    expect(miss2.status).toBe(400)
    expect(((await miss2.json()) as any).data.attemptsLeft).toBe(1)

    const miss3 = await req('/api/auth/captcha/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': testIp },
      body: JSON.stringify({ captchaId: capBody.data.captchaId, ...wrongTrail })
    })
    expect(miss3.status).toBe(400)
    const miss3Body = (await miss3.json()) as any
    expect(miss3Body.data.attemptsLeft).toBe(0)
    expect(miss3Body.data.needRefresh).toBe(true)

    // Deleted puzzle cannot be verified anymore
    const postDelete = await req('/api/auth/captcha/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': testIp },
      body: JSON.stringify({ captchaId: capBody.data.captchaId, ...exactTrail })
    })
    expect(postDelete.status).toBe(400)
    expect(((await postDelete.json()) as any).data.needRefresh).toBe(true)

    // 4. Solve fresh challenge cleanly and verify single-use pass token enforcement
    const validCaptchaToken = await solveSliderCaptcha(env, testIp)
    const okLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': testIp },
      body: JSON.stringify({ username: 'admin', password: 'admin123', captchaToken: validCaptchaToken })
    })
    expect(okLogin.status).toBe(200)

    const replayLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': testIp },
      body: JSON.stringify({ username: 'admin', password: 'admin123', captchaToken: validCaptchaToken })
    })
    expect(replayLogin.status).toBe(403)

    // 5. Captcha endpoint throttles abusive bursts (> 40 requests / 300s)
    const rlIp = '198.51.100.88'
    for (let i = 0; i < 40; i++) {
      const okRl = await req('/api/auth/captcha', { headers: { 'CF-Connecting-IP': rlIp } })
      expect(okRl.status).toBe(200)
    }
    const blockedRl = await req('/api/auth/captcha', { headers: { 'CF-Connecting-IP': rlIp } })
    expect(blockedRl.status).toBe(429)
  }, 15_000)

  it('enforces post-audit RBAC guards, URL scheme validation, cookie clearing on password reset, and captcha verify rate-limit', async () => {
    // 1. Admin cannot remove superadmin role 1 from user 1
    const removeSelfRole = await req('/api/users/1/roles', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ roleIds: [2] })
    })
    expect(removeSelfRole.status).toBe(400)

    // 2. Non-positive or NaN IDs rejected cleanly with 400 on users/roles/menus
    for (const badPath of ['/api/users/abc', '/api/users/0/roles', '/api/roles/abc/menus', '/api/menus/abc']) {
      const r = await req(badPath, { headers: { Authorization: `Bearer ${adminToken}` } })
      expect(r.status).toBe(400)
    }

    // 3. Sub-manager with user edit/resetPwd cannot escalate to superadmin or modify user 1
    const roleCreateRes = await req('/api/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: '用户管理员', code: 'user_ops', description: '管理普通用户' })
    })
    expect(roleCreateRes.status).toBe(200)
    const subRoleId = ((await roleCreateRes.json()) as any).data.id
    await req(`/api/roles/${subRoleId}/menus`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ menuIds: [11, 111, 112, 113, 115] })
    })

    await req('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        username: 'sub_mgr',
        password: 'password123',
        nickname: 'SubMgr',
        roleIds: [subRoleId]
      })
    })
    const subCaptcha = await solveSliderCaptcha(env, '198.51.100.61')
    const subLoginRes = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.61' },
      body: JSON.stringify({ username: 'sub_mgr', password: 'password123', captchaToken: subCaptcha })
    })
    const subToken = ((await subLoginRes.json()) as any).data.token

    // Sub-manager blocked from menu tree (lacks menu/role list permissions)
    const treeForbidden = await req('/api/menus/tree', {
      headers: { Authorization: `Bearer ${subToken}` }
    })
    expect(treeForbidden.status).toBe(403)

    // Sub-manager cannot create user with role 1, reset user 1 password, or change user 1 roles
    const escalateCreate = await req('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${subToken}` },
      body: JSON.stringify({ username: 'hacker_admin', password: 'password123', roleIds: [1] })
    })
    expect(escalateCreate.status).toBe(403)

    const resetAdminPwd = await req('/api/users/1/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${subToken}` },
      body: JSON.stringify({ password: 'newpassword123' })
    })
    expect(resetAdminPwd.status).toBe(403)

    const editAdminRole = await req('/api/users/1/roles', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${subToken}` },
      body: JSON.stringify({ roleIds: [1, subRoleId] })
    })
    expect(editAdminRole.status).toBe(403)

    // 4. Reject unsafe URL schemes on avatar & cocktail imageUrl
    const badAvatar = await req('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${subToken}` },
      body: JSON.stringify({ avatar: 'javascript:alert(1)' })
    })
    expect(badAvatar.status).toBe(400)

    const badCocktailImg = await req('/api/cocktail/creations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'XSS特调',
        baseId: 1,
        ingredients: [{ id: 1, amount: 30, unit: 'ml' }],
        imageUrl: 'javascript:alert(1)'
      })
    })
    expect(badCocktailImg.status).toBe(400)

    // 5. Changing password clears HttpOnly session cookie immediately
    const pwdChange = await req('/api/auth/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${subToken}` },
      body: JSON.stringify({ oldPassword: 'password123', newPassword: 'password456' })
    })
    expect(pwdChange.status).toBe(200)
    const clearedCookie = pwdChange.headers.get('set-cookie') || ''
    expect(clearedCookie).toContain('ll_admin_session=;')
    expect(clearedCookie).toContain('Max-Age=0')

    // 6. Captcha verify endpoint throttles abusive bursts (> 60 requests / 300s)
    const verifyRlIp = '198.51.100.89'
    for (let i = 0; i < 60; i++) {
      const r = await req('/api/auth/captcha/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': verifyRlIp },
        body: JSON.stringify({
          captchaId: 'nonexistent-challenge',
          x: 120,
          durationMs: 500,
          trail: [{ x: 0, y: 0, t: 0 }]
        })
      })
      expect(r.status).toBe(400)
    }
    const verifyBlocked = await req('/api/auth/captcha/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': verifyRlIp },
      body: JSON.stringify({
        captchaId: 'nonexistent-challenge',
        x: 120,
        durationMs: 500,
        trail: [{ x: 0, y: 0, t: 0 }]
      })
    })
    expect(verifyBlocked.status).toBe(429)

    // 7. Turnstile failure on login does NOT prematurely burn single-use slider captchaToken
    const origFetch = globalThis.fetch
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
        const bodyParams = new URLSearchParams(String(init?.body || ''))
        const tok = bodyParams.get('response') || ''
        if (tok === 'valid-admin-login-retry') {
          return new Response(
            JSON.stringify({
              success: true,
              action: 'admin_login',
              hostname: 'admin.chengduxiaotiantian.cyou'
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
        }
        return new Response(JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        })
      }
      return origFetch(input, init)
    }) as typeof fetch

    try {
      const guardedEnv: Bindings = {
        ...env,
        APP_ENV: 'production',
        TURNSTILE_SECRET: '0x4AAAAAAATESTSECRET',
        TURNSTILE_ADMIN_HOSTNAMES: 'admin.chengduxiaotiantian.cyou'
      }
      const preservedCaptcha = await solveSliderCaptcha(guardedEnv, '203.0.113.78')
      const turnstileFail = await app.fetch(
        new Request('https://admin.chengduxiaotiantian.cyou/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.78' },
          body: JSON.stringify({
            username: 'admin',
            password: 'admin123',
            captchaToken: preservedCaptcha,
            'cf-turnstile-response': 'expired-turnstile-token'
          })
        }),
        guardedEnv
      )
      expect(turnstileFail.status).toBe(403)

      // Retrying with valid Turnstile token + SAME slider captchaToken succeeds!
      const turnstilePass = await app.fetch(
        new Request('https://admin.chengduxiaotiantian.cyou/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.78' },
          body: JSON.stringify({
            username: 'admin',
            password: 'admin123',
            captchaToken: preservedCaptcha,
            'cf-turnstile-response': 'valid-admin-login-retry'
          })
        }),
        guardedEnv
      )
      expect(turnstilePass.status).toBe(200)
    } finally {
      globalThis.fetch = origFetch
    }
  })

  it('enforces Wave 3 deep vulnerability defenses (CSRF, X-Forwarded-Host spoofing, JWT alg/HMAC domain separation, chunked audit DoS, SSRF, IDOR & secret redaction)', async () => {
    // 1. Baseline API security headers present on JSON endpoints
    const healthRes = await req('/api/health')
    expect(healthRes.status).toBe(200)
    expect(healthRes.headers.get('x-content-type-options')).toBe('nosniff')
    expect(healthRes.headers.get('x-frame-options')).toBe('DENY')
    expect(healthRes.headers.get('referrer-policy')).toBe('no-referrer')

    // 2. Cookie-auth CSRF defense blocks cross-site & sibling guest-subdomain mutations
    const csrfProdEnv: Bindings = {
      ...env,
      APP_ENV: 'production',
      JWT_SECRET: 'prod-csrf-test-secret-key-at-least-32-chars',
      FRONTEND_URL: 'https://admin.chengduxiaotiantian.cyou',
      TURNSTILE_WEB_HOSTNAMES: 'chengduxiaotiantian.cyou,www.chengduxiaotiantian.cyou,lovelounge-web.pages.dev',
      TURNSTILE_ADMIN_HOSTNAMES: 'admin.chengduxiaotiantian.cyou,lovelounge-admin.pages.dev'
    }
    const adminPass = await signHumanPass('admin', 'admin.chengduxiaotiantian.cyou', csrfProdEnv)
    const loginCap = await solveSliderCaptcha(csrfProdEnv, '203.0.113.91')
    const prodCookieLogin = await app.fetch(
      new Request('https://admin.chengduxiaotiantian.cyou/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '203.0.113.91',
          Cookie: `ll_human_pass=${encodeURIComponent(adminPass.cookieValue)}`
        },
        body: JSON.stringify({
          username: 'admin',
          password: 'admin123',
          captchaToken: loginCap
        })
      }),
      csrfProdEnv
    )
    expect(prodCookieLogin.status).toBe(200)
    const sessionCookie = (prodCookieLogin.headers.get('set-cookie') || '').split(';')[0]
    expect(sessionCookie.startsWith('ll_admin_session=')).toBe(true)

    // 2a. External evil Origin blocked (403)
    const evilCsrf = await app.fetch(
      new Request('https://admin.chengduxiaotiantian.cyou/api/system/configs/site_name', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://evil.example',
          Cookie: sessionCookie
        },
        body: JSON.stringify({ configValue: 'Hacked' })
      }),
      csrfProdEnv
    )
    expect(evilCsrf.status).toBe(403)

    // 2b. Sibling public guest subdomain Origin (same eTLD+1!) blocked (403)
    const siblingSubdomainCsrf = await app.fetch(
      new Request('https://admin.chengduxiaotiantian.cyou/api/system/configs/site_name', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://chengduxiaotiantian.cyou',
          'Sec-Fetch-Site': 'same-site',
          Cookie: sessionCookie
        },
        body: JSON.stringify({ configValue: 'Subdomain-CSRF' })
      }),
      csrfProdEnv
    )
    expect(siblingSubdomainCsrf.status).toBe(403)

    // 2c. Stripped Origin/Referer without X-Requested-With in production blocked (403)
    const strippedOriginCsrf = await app.fetch(
      new Request('https://admin.chengduxiaotiantian.cyou/api/system/configs/site_name', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie
        },
        body: JSON.stringify({ configValue: 'NoOrigin-CSRF' })
      }),
      csrfProdEnv
    )
    expect(strippedOriginCsrf.status).toBe(403)

    // 2d. Legitimate same-origin admin console mutation succeeds (200)
    const legitCookiePut = await app.fetch(
      new Request('https://admin.chengduxiaotiantian.cyou/api/system/configs/site_name', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://admin.chengduxiaotiantian.cyou',
          'X-Requested-With': 'XMLHttpRequest',
          Cookie: sessionCookie
        },
        body: JSON.stringify({ configValue: 'LoveLounge' })
      }),
      csrfProdEnv
    )
    expect(legitCookiePut.status).toBe(200)

    // 3. X-Forwarded-Host spoofing on direct custom domain cannot bypass HumanPass host binding
    const altHostPass = await signHumanPass('web', 'lovelounge-web.pages.dev', csrfProdEnv)
    const spoofedHostStatus = await app.fetch(
      new Request('https://chengduxiaotiantian.cyou/api/public/turnstile/status?scope=web', {
        headers: {
          Cookie: `ll_human_pass=${encodeURIComponent(altHostPass.cookieValue)}`,
          'X-Forwarded-Host': 'lovelounge-web.pages.dev'
        }
      }),
      csrfProdEnv
    )
    expect(spoofedHostStatus.status).toBe(200)
    expect(((await spoofedHostStatus.json()) as any).data.verified).toBe(false)

    // 4. JWT header alg confusion & unprefixed OAuth state HMAC forgery rejected
    const secret = getJwtSecret(env)
    const badHeaderB64 = toBase64Url(JSON.stringify({ alg: 'HS384', typ: 'JWT' }))
    const fakePayloadB64 = toBase64Url(
      JSON.stringify({
        sub: 'admin',
        uid: 1,
        jti: 'forged-jti',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600
      })
    )
    const rawKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    )
    const sig = await crypto.subtle.sign(
      'HMAC',
      rawKey,
      new TextEncoder().encode(`${badHeaderB64}.${fakePayloadB64}`)
    )
    const tamperedAlgJwt = `${badHeaderB64}.${fakePayloadB64}.${toBase64Url(new Uint8Array(sig))}`
    expect(await verifyJwt(tamperedAlgJwt, secret)).toBeNull()

    // Unprefixed HMAC using raw JWT secret must NOT validate as an OAuth state token
    const oauthPayloadB64 = toBase64Url(JSON.stringify({ uid: 1, nonce: 'n1', ts: Date.now() }))
    const rawOauthSig = await crypto.subtle.sign(
      'HMAC',
      rawKey,
      new TextEncoder().encode(oauthPayloadB64)
    )
    const crossDomainForgedState = `${oauthPayloadB64}.${toBase64Url(new Uint8Array(rawOauthSig))}`
    expect(await verifyOAuthState(crossDomainForgedState, secret)).toBeNull()
    const validState = await signOAuthState(1, 'n1', secret)
    expect(await verifyOAuthState(validState, secret)).toEqual({ userId: 1, nonce: 'n1' })

    // 5. Chunked oversized JSON body does not crash auditLogMiddleware; pagination clamps Infinity/floats
    const bigText = 'A'.repeat(70_000)
    const chunkedJson = JSON.stringify({ recipientName: 'DoS', content: bigText })
    const encoder = new TextEncoder()
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const bytes = encoder.encode(chunkedJson)
        controller.enqueue(bytes.subarray(0, 35_000))
        controller.enqueue(bytes.subarray(35_000))
        controller.close()
      }
    })
    const chunkedReq = new Request('http://localhost/api/love-cards', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: stream,
      // @ts-expect-error Node 24 fetch duplex option for streaming Request body
      duplex: 'half'
    })
    const chunkedRes = await app.fetch(chunkedReq, env)
    expect(chunkedRes.status).toBe(400)

    const infPageRes = await req('/api/love-cards?current=Infinity&size=1.9', {
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    expect(infPageRes.status).toBe(200)
    const infPageData = ((await infPageRes.json()) as any).data
    expect(infPageData.current).toBe(1)
    expect(infPageData.size).toBe(1)

    // 6. SSRF bypass vectors, production HTTPS enforcement, secret redaction & assetUrl scheme whitelist
    expect(() => normalizeAndValidateUrl('https://user:pass@api.openai.com/v1')).toThrow()
    expect(() => normalizeAndValidateUrl('https://evil.localhost/v1')).toThrow()
    expect(() => normalizeAndValidateUrl('https://224.0.0.1/v1')).toThrow()
    expect(() => normalizeAndValidateUrl('https://[2001:db8::1]/v1')).toThrow()
    expect(() => normalizeAndValidateUrl('https://[64:ff9b::7f00:1]/v1')).toThrow()
    expect(() =>
      normalizeAndValidateUrl('http://api.openai.com/v1', { requireHttps: true })
    ).toThrow()
    expect(
      normalizeAndValidateUrl('https://api.openai.com/v1/', { requireHttps: true })
    ).toBe('https://api.openai.com/v1')

    const redacted = redactSecrets(
      'GET https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSySecretKey1234567890 failed with Bearer ya29.a0AfH6SMC_secret and sk-proj-1234567890abcdef'
    )
    expect(redacted).not.toContain('AIzaSySecretKey1234567890')
    expect(redacted).not.toContain('ya29.a0AfH6SMC_secret')
    expect(redacted).not.toContain('sk-proj-1234567890abcdef')

    const resolveAsset = createResolveAssetUrl('/api')
    expect(resolveAsset('javascript:alert(1)')).toBe('')
    expect(resolveAsset('data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==')).toBe('')
    expect(resolveAsset('//evil.example/payload.png')).toBe('')
    expect(resolveAsset('/api/r2/posters/1.jpg')).toBe('/api/r2/posters/1.jpg')
    expect(resolveAsset('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo='
    )

    // 7. Paired loveCardId IDOR, unpublished like guard, AI log scoping & super-admin log purge guard
    const adminPrivateCardRes = await req('/api/love-cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        recipientName: 'SecretDraft',
        content: '管理员未公开的私密信笺草稿',
        status: 0
      })
    })
    expect(adminPrivateCardRes.status).toBe(200)
    const privateCardId = ((await adminPrivateCardRes.json()) as any).data.id

    // Create sub-operator with creator + system:config:query/edit + system:log:list (non-admin)
    const opsRoleRes = await req('/api/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: '配置协管员', code: 'cfg_ops', description: '非超管配置员' })
    })
    const opsRoleId = ((await opsRoleRes.json()) as any).data.id
    await req(`/api/roles/${opsRoleId}/menus`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ menuIds: [2, 21, 22, 3, 31, 32, 35, 36, 39, 351] })
    })
    await req('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        username: 'cfg_operator',
        password: 'password123',
        nickname: 'CfgOp',
        roleIds: [opsRoleId]
      })
    })
    const opsCap = await solveSliderCaptcha(env, '198.51.100.92')
    const opsLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.92' },
      body: JSON.stringify({ username: 'cfg_operator', password: 'password123', captchaToken: opsCap })
    })
    const opsToken = ((await opsLogin.json()) as any).data.token

    // 7a. Non-owner cannot pair another user's private love card onto a cocktail (403)
    const pairPrivateDrink = await req('/api/cocktail/creations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${opsToken}` },
      body: JSON.stringify({
        name: '探针特调',
        baseId: 1,
        ingredients: [{ id: 1, amount: 30, unit: 'ml' }],
        loveCardId: privateCardId,
        status: 1
      })
    })
    expect(pairPrivateDrink.status).toBe(403)

    // 7b. Non-owner cannot like another user's private love card (403), and repeat like on public card hits 429
    const likePrivateCard = await req(`/api/love-cards/${privateCardId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${opsToken}` }
    })
    expect(likePrivateCard.status).toBe(403)

    const firstLikePublic = await req('/api/love-cards/1/like', {
      method: 'POST',
      headers: { Authorization: `Bearer ${opsToken}` }
    })
    expect(firstLikePublic.status).toBe(200)
    const spamLikePublic = await req('/api/love-cards/1/like', {
      method: 'POST',
      headers: { Authorization: `Bearer ${opsToken}` }
    })
    expect(spamLikePublic.status).toBe(429)

    // 7c. Non-admin with system:config:edit CANNOT purge audit logs (403)
    const nonAdminPurge = await req('/api/system/logs/clean', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${opsToken}` }
    })
    expect(nonAdminPurge.status).toBe(403)

    // 7d. Non-admin AI generation logs are scoped strictly to their own user_id
    await env.DB.prepare(
      `INSERT INTO ai_generation_log (cocktail_name, input_description, generated_prompt, image_url, status, user_id)
       VALUES ('AdminSecretDrink', 'secret', 'secret prompt', '/api/r2/a.png', 1, 1)`
    ).run()
    const opsAiLogsRes = await req('/api/system/ai-config/logs', {
      headers: { Authorization: `Bearer ${opsToken}` }
    })
    expect(opsAiLogsRes.status).toBe(200)
    expect(((await opsAiLogsRes.json()) as any).data.records).toHaveLength(0)

    // 7e. Invalid config key & invalid dict ID rejected cleanly with 400
    const badCfgKey = await req('/api/system/configs/bad$key!', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ configValue: '1' })
    })
    expect(badCfgKey.status).toBe(400)

    const badDictId = await req('/api/system/dict/types/abc', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: '测试' })
    })
    expect(badDictId.status).toBe(400)
  })
})
