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
  hashPassword,
  signOAuthState,
  verifyOAuthState,
  verifyPassword
} from '../src/lib/crypto'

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
    async put(key: string, value: string) {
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
    const seedSql = readFileSync(resolve(__dirname, '../migrations/seed.sql'), 'utf-8')
    sqlite.exec(initSql)
    sqlite.exec(seedSql)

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
    expect(body.data.bindings).toEqual({ d1: 'ok', kv: true, r2: true })
  })

  it('logs in seeded admin user and stores session in KV', async () => {
    const res = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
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
    const aliceLogin = await req('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice', password: 'password123' })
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

    // Verify public R2 proxy serves bytes
    const proxyRes = await req(uploadedFileUrl)
    expect(proxyRes.status).toBe(200)
    expect(proxyRes.headers.get('content-type')).toBe('image/png')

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
})
