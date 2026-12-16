// Cloudflare Workers KV cache & session management layer

export const CACHE_KEYS = {
  session: (jti: string) => `session:${jti}`,
  userSessions: (userId: number) => `user_sessions:${userId}`,
  userRevokedBefore: (userId: number) => `user_revoked_before:${userId}`,
  loginAttempts: (ip: string, username: string) => `auth:fail:${ip}:${username.toLowerCase()}`,
  sliderCaptcha: (id: string) => `auth:captcha:${id}`,
  sliderPass: (id: string) => `auth:captcha_pass:${id}`,
  sliderRateLimit: (ip: string) => `auth:captcha_rl:${ip}`,
  sliderVerifyRateLimit: (ip: string) => `auth:captcha_verify_rl:${ip}`,
  galaxyCards: 'galaxy:love_cards',
  galaxyCocktails: 'galaxy:cocktails',
  cocktailBases: 'cocktail:bases',
  cocktailIngredients: 'cocktail:ingredients',
  portalData: 'public:portal',
  dashboardOverview: 'admin:overview',
  publicLikeLimit: (kind: string, id: number, ip: string) => `public:like:${kind}:${id}:${ip}`,
  publicViewLimit: (kind: string, id: number, ip: string) => `public:view:${kind}:${id}:${ip}`,
  publicCardSubmitLimit: (ip: string) => `public:submit:card:${ip}`,
  publicMoodAiLimit: (ip: string) => `public:mood_ai:${ip}`,
  sysConfigs: 'sys:configs',
  aiModels: (type: string) => `ai:models:${type}`,
  oauthPkce: (nonce: string) => `oauth:pkce:${nonce}`
} as const

export interface CachedSession {
  userId: number
  username: string
  nickname: string
  avatar: string
  email: string
  phone: string
  bio: string
  roles: string[]
  permissions: string[]
  jti: string
}

export async function kvGetJson<T>(kv: KVNamespace, key: string): Promise<T | null> {
  try {
    return await kv.get<T>(key, 'json')
  } catch {
    return null
  }
}

const MIN_KV_TTL_SECONDS = 60

export async function kvPutWithTtl(
  kv: KVNamespace,
  key: string,
  value: string,
  expirationTtl = MIN_KV_TTL_SECONDS
): Promise<void> {
  const safeTtl = Math.max(MIN_KV_TTL_SECONDS, Math.floor(expirationTtl))
  await kv.put(key, value, { expirationTtl: safeTtl })
}

export async function kvSetJson(
  kv: KVNamespace,
  key: string,
  value: unknown,
  expirationTtl = 300
): Promise<void> {
  const safeTtl = Math.max(MIN_KV_TTL_SECONDS, Math.floor(expirationTtl))
  await kv.put(key, JSON.stringify(value), { expirationTtl: safeTtl })
}

export async function kvDelete(kv: KVNamespace, ...keys: string[]): Promise<void> {
  await Promise.all(keys.map((k) => kv.delete(k)))
}

// ---------- Session Lifecycle in KV ----------

const SESSION_TTL_SECONDS = 86_400 // 24 hours

export async function saveSession(kv: KVNamespace, session: CachedSession): Promise<void> {
  await kvSetJson(kv, CACHE_KEYS.session(session.jti), session, SESSION_TTL_SECONDS)

  // Track active JTIs per user so password change / disable can revoke all sessions
  const existing = (await kvGetJson<string[]>(kv, CACHE_KEYS.userSessions(session.userId))) ?? []
  const uniqueExisting = existing.filter((id) => id !== session.jti)
  const overflowCount = Math.max(0, uniqueExisting.length - 9)
  const evicted = overflowCount > 0 ? uniqueExisting.slice(0, overflowCount) : []
  const next = [...uniqueExisting.slice(overflowCount), session.jti]

  await Promise.all([
    ...evicted.map((jti) => kv.delete(CACHE_KEYS.session(jti))),
    kvSetJson(kv, CACHE_KEYS.userSessions(session.userId), next, SESSION_TTL_SECONDS)
  ])
}

export async function getUserRevokedBefore(kv: KVNamespace, userId: number): Promise<number> {
  const raw = await kv.get(CACHE_KEYS.userRevokedBefore(userId))
  if (!raw) return 0
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

export async function getSession(kv: KVNamespace, jti: string): Promise<CachedSession | null> {
  return kvGetJson<CachedSession>(kv, CACHE_KEYS.session(jti))
}

export async function revokeSession(kv: KVNamespace, jti: string, userId?: number): Promise<void> {
  await kv.delete(CACHE_KEYS.session(jti))
  if (userId) {
    const existing = (await kvGetJson<string[]>(kv, CACHE_KEYS.userSessions(userId))) ?? []
    const remaining = existing.filter((id) => id !== jti)
    if (remaining.length > 0) {
      await kvSetJson(kv, CACHE_KEYS.userSessions(userId), remaining, SESSION_TTL_SECONDS)
    } else {
      await kv.delete(CACHE_KEYS.userSessions(userId))
    }
  }
}

export async function revokeAllUserSessions(kv: KVNamespace, userId: number): Promise<void> {
  const existing = (await kvGetJson<string[]>(kv, CACHE_KEYS.userSessions(userId))) ?? []
  const revokedAt = String(Math.floor(Date.now() / 1000))
  await Promise.all([
    ...existing.map((jti) => kv.delete(CACHE_KEYS.session(jti))),
    kv.delete(CACHE_KEYS.userSessions(userId)),
    kvPutWithTtl(kv, CACHE_KEYS.userRevokedBefore(userId), revokedAt, SESSION_TTL_SECONDS)
  ])
}

// ---------- Domain Cache Invalidators ----------

export async function invalidateLoveCardCache(kv: KVNamespace): Promise<void> {
  await kvDelete(kv, CACHE_KEYS.galaxyCards, CACHE_KEYS.portalData, CACHE_KEYS.dashboardOverview)
}

export async function invalidateCocktailCache(kv: KVNamespace): Promise<void> {
  await kvDelete(
    kv,
    CACHE_KEYS.galaxyCocktails,
    CACHE_KEYS.cocktailBases,
    CACHE_KEYS.cocktailIngredients,
    CACHE_KEYS.portalData,
    CACHE_KEYS.dashboardOverview
  )
}
