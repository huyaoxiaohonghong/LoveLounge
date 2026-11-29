// Cloudflare Workers KV cache & session management layer

export const CACHE_KEYS = {
  session: (jti: string) => `session:${jti}`,
  userSessions: (userId: number) => `user_sessions:${userId}`,
  loginAttempts: (ip: string, username: string) => `auth:fail:${ip}:${username.toLowerCase()}`,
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

export async function kvSetJson(
  kv: KVNamespace,
  key: string,
  value: unknown,
  expirationTtl = 300
): Promise<void> {
  await kv.put(key, JSON.stringify(value), { expirationTtl })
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
  const next = Array.from(new Set([...existing.slice(-9), session.jti]))
  await kvSetJson(kv, CACHE_KEYS.userSessions(session.userId), next, SESSION_TTL_SECONDS)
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
  await Promise.all([
    ...existing.map((jti) => kv.delete(CACHE_KEYS.session(jti))),
    kv.delete(CACHE_KEYS.userSessions(userId))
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
