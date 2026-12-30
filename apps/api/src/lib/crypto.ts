// Web Crypto API security primitives for Cloudflare Workers
// Zero Node-native dependencies: PBKDF2-SHA256, HMAC-SHA256 JWT, AES-GCM, PKCE

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function fromHex(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) throw new Error('Invalid hex string')
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  }
  return bytes
}

export function toBase64Url(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? encoder.encode(input) : input
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

export function fromBase64Url(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }
  return diff === 0
}

// ---------- Password Hashing (PBKDF2-SHA256) ----------

const PBKDF2_ITERATIONS = 100_000

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits'
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  )
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(new Uint8Array(bits))}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') {
    return false
  }
  const iterations = Number(parts[1])
  if (!Number.isInteger(iterations) || iterations < 10_000) {
    return false
  }
  const salt = fromHex(parts[2])
  const expected = fromHex(parts[3])
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits'
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    expected.length * 8
  )
  return timingSafeEqual(new Uint8Array(bits), expected)
}

// ---------- JWT (HS256) ----------

export interface JwtPayload {
  sub: string
  uid: number
  jti: string
  iat: number
  exp: number
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

async function importScopedHmacKey(domain: string, secret: string): Promise<CryptoKey> {
  return importHmacKey(`${domain}:${secret}`)
}

export async function signJwt(
  payload: Omit<JwtPayload, 'iat' | 'exp'>,
  secret: string,
  expiresInSeconds = 86400
): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const fullPayload: JwtPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds
  }
  const headerB64 = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payloadB64 = toBase64Url(JSON.stringify(fullPayload))
  const signingInput = `${headerB64}.${payloadB64}`

  const key = await importHmacKey(secret)
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(signingInput))
  return `${signingInput}.${toBase64Url(new Uint8Array(sig))}`
}

export async function verifyJwt(token: string, secret: string): Promise<JwtPayload | null> {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [headerB64, payloadB64, sigB64] = parts

  try {
    const header = JSON.parse(decoder.decode(fromBase64Url(headerB64))) as { alg?: unknown }
    if (!header || header.alg !== 'HS256') {
      return null
    }

    const key = await importHmacKey(secret)
    const sigBytes = fromBase64Url(sigB64)
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      encoder.encode(`${headerB64}.${payloadB64}`)
    )
    if (!valid) return null

    const payload = JSON.parse(decoder.decode(fromBase64Url(payloadB64))) as JwtPayload
    const now = Math.floor(Date.now() / 1000)
    if (
      !Number.isFinite(payload.exp) ||
      payload.exp < now ||
      !Number.isFinite(payload.iat) ||
      !Number.isInteger(payload.uid) ||
      payload.uid <= 0 ||
      typeof payload.jti !== 'string' ||
      payload.jti.length === 0
    ) {
      return null
    }
    return payload
  } catch {
    return null
  }
}

// ---------- Secret Encryption (AES-256-GCM) ----------

async function deriveAesKey(keyMaterial: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(keyMaterial))
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

export async function encryptSecret(plainText: string, keyMaterial: string): Promise<string> {
  if (!plainText) return ''
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveAesKey(keyMaterial)
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(plainText))
  return `v1:${toBase64Url(iv)}:${toBase64Url(new Uint8Array(encrypted))}`
}

export async function decryptSecret(cipherText: string, keyMaterial: string): Promise<string> {
  if (!cipherText) return ''
  if (!cipherText.startsWith('v1:')) {
    // Graceful fallback for legacy plaintext if migrated
    return cipherText
  }
  const [, ivB64, dataB64] = cipherText.split(':')
  const iv = fromBase64Url(ivB64)
  const data = fromBase64Url(dataB64)
  const key = await deriveAesKey(keyMaterial)
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)
  return decoder.decode(decrypted)
}

// ---------- OAuth PKCE & Signed State ----------

export async function generatePkcePair(): Promise<{ codeVerifier: string; codeChallenge: string }> {
  const randomBytes = crypto.getRandomValues(new Uint8Array(32))
  const codeVerifier = toBase64Url(randomBytes)
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(codeVerifier))
  const codeChallenge = toBase64Url(new Uint8Array(digest))
  return { codeVerifier, codeChallenge }
}

export async function signOAuthState(userId: number, nonce: string, secret: string): Promise<string> {
  const payload = JSON.stringify({ uid: userId, nonce, ts: Date.now() })
  const payloadB64 = toBase64Url(payload)
  const key = await importScopedHmacKey('oauth-state', secret)
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64))
  return `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`
}

export async function verifyOAuthState(
  state: string,
  secret: string,
  maxAgeMs = 10 * 60 * 1000
): Promise<{ userId: number; nonce: string } | null> {
  const parts = state.split('.')
  if (parts.length !== 2) return null
  const [payloadB64, sigB64] = parts

  try {
    const key = await importScopedHmacKey('oauth-state', secret)
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(sigB64),
      encoder.encode(payloadB64)
    )
    if (!valid) return null

    const parsed = JSON.parse(decoder.decode(fromBase64Url(payloadB64))) as {
      uid: number
      nonce: string
      ts: number
    }
    if (
      !Number.isInteger(parsed.uid) ||
      parsed.uid <= 0 ||
      typeof parsed.nonce !== 'string' ||
      !parsed.nonce ||
      !Number.isFinite(parsed.ts) ||
      Date.now() - parsed.ts > maxAgeMs
    ) {
      return null
    }
    return { userId: parsed.uid, nonce: parsed.nonce }
  } catch {
    return null
  }
}

// ---------- Helpers ----------

export function redactSecrets(input: string): string {
  if (!input) return ''
  return input
    .replace(/([?&](?:key|api_key|apikey|token|access_token|refresh_token|client_secret)=)[^&\s"']+/gi, '$1***')
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1***')
    .replace(/\bAIza[0-9A-Za-z_-]{16,}\b/g, 'AIza***')
    .replace(/\bsk-[A-Za-z0-9_-]{12,}\b/g, 'sk-***')
    .replace(/\bya29\.[0-9A-Za-z._-]+/g, 'ya29.***')
}

export function maskApiKey(apiKey: string): string {
  if (!apiKey) return ''
  if (apiKey.length <= 8) return '***'
  return `${apiKey.slice(0, 4)}***${apiKey.slice(-4)}`
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 2)} ${units[i]}`
}

export function getJwtSecret(env: { JWT_SECRET?: string; APP_ENV?: string }): string {
  if (env.JWT_SECRET && env.JWT_SECRET.length >= 16) {
    return env.JWT_SECRET
  }
  if (env.APP_ENV === 'production') {
    throw new Error('Production environment requires a strong JWT_SECRET (>= 16 chars)')
  }
  return 'lovelounge-dev-jwt-secret-change-in-production'
}

export function getEncryptionKey(env: { ENCRYPTION_KEY?: string; JWT_SECRET?: string; APP_ENV?: string }): string {
  return env.ENCRYPTION_KEY && env.ENCRYPTION_KEY.length >= 16
    ? env.ENCRYPTION_KEY
    : getJwtSecret(env)
}
