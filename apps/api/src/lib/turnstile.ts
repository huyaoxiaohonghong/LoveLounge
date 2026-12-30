// Canonical Cloudflare Turnstile server-side Siteverify & signed clearance pass cookies
// Zero Node-native dependencies: uses Web Crypto HMAC-SHA256 + fetch to challenges.cloudflare.com.

import type { Context } from 'hono'
import type { AppEnv } from '../types/env'
import { fromBase64Url, getJwtSecret, toBase64Url } from './crypto'

export type TurnstileScope = 'web' | 'admin'
export type TurnstileAction = 'web_entry' | 'admin_entry' | 'submit_letter' | 'admin_login'

export const HUMAN_PASS_COOKIE_NAME = 'll_human_pass'
export const HUMAN_PASS_TTL_SECONDS = 12 * 60 * 60 // 12 hours

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify'
const LOCAL_ONLY_HOSTS = new Set(['localhost', '127.0.0.1'])
const encoder = new TextEncoder()
const decoder = new TextDecoder()

interface SiteverifyApiResult {
  success?: boolean
  action?: string
  hostname?: string
  challenge_ts?: string
  'error-codes'?: string[]
}

export interface TurnstileVerifyResult {
  ok: boolean
  skipped?: boolean
  hostname?: string
  errorCodes?: string[]
}

export interface HumanPassPayload {
  scope: TurnstileScope
  host: string
  iat: number
  exp: number
}

function parseHostnameSet(raw?: string, isProd = false): Set<string> {
  const out = new Set<string>()
  for (const item of (raw ?? '').split(',')) {
    const cleaned = item.trim().toLowerCase()
    if (!cleaned) continue
    // Never allow localhost / 127.0.0.1 in a production expected-hostname allowlist
    if (isProd && LOCAL_ONLY_HOSTS.has(cleaned)) continue
    out.add(cleaned)
  }
  return out
}

export function getExpectedHostnames(
  env: AppEnv['Bindings'],
  action: TurnstileAction
): Set<string> {
  const isProd = env.APP_ENV === 'production'
  const scopedRaw =
    action === 'web_entry' || action === 'submit_letter'
      ? env.TURNSTILE_WEB_HOSTNAMES || env.TURNSTILE_HOSTNAMES
      : env.TURNSTILE_ADMIN_HOSTNAMES || env.TURNSTILE_HOSTNAMES
  return parseHostnameSet(scopedRaw, isProd)
}

export function isTurnstileEnforced(env: AppEnv['Bindings']): boolean {
  return env.APP_ENV === 'production' || Boolean(env.TURNSTILE_SECRET?.trim())
}

/**
 * Resolves the effective request hostname without trusting arbitrary client-spoofed
 * X-Forwarded-Host headers. Only accepts X-Forwarded-Host on *.workers.dev fallback
 * hops when the forwarded hostname belongs to the configured scope allowlist.
 */
export function resolveEffectiveHostname(c: Context<AppEnv>, scope: TurnstileScope): string {
  const directHost = new URL(c.req.url).hostname.trim().toLowerCase()
  if (directHost.endsWith('.workers.dev')) {
    const forwarded = (c.req.header('X-Forwarded-Host') ?? '')
      .split(',')[0]
      .trim()
      .toLowerCase()
      .split(':')[0]
    if (forwarded) {
      const allowed = getExpectedHostnames(
        c.env,
        scope === 'admin' ? 'admin_entry' : 'web_entry'
      )
      if (allowed.has(forwarded)) {
        return forwarded
      }
    }
  }
  return directHost
}

export async function verifyTurnstileToken(
  env: AppEnv['Bindings'],
  token: unknown,
  expectedAction: TurnstileAction,
  clientIp?: string
): Promise<TurnstileVerifyResult> {
  const secret = env.TURNSTILE_SECRET?.trim()
  const isProd = env.APP_ENV === 'production'

  if (!secret) {
    // Production must fail closed if secret is missing; local dev/tests without secret skip cleanly
    if (isProd) {
      return { ok: false, errorCodes: ['missing-secret'] }
    }
    return { ok: true, skipped: true }
  }

  const expectedHostnames = getExpectedHostnames(env, expectedAction)
  if (
    typeof token !== 'string' ||
    token.length === 0 ||
    token.length > 2048 ||
    expectedHostnames.size === 0
  ) {
    return { ok: false, errorCodes: ['invalid-input-response'] }
  }

  let result: SiteverifyApiResult
  try {
    const body = new URLSearchParams({
      secret,
      response: token
    })
    if (clientIp && clientIp !== 'anonymous') {
      body.set('remoteip', clientIp)
    }

    const r = await fetch(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body
    })
    if (!r.ok) {
      return { ok: false, errorCodes: [`siteverify-http-${r.status}`] }
    }
    result = (await r.json()) as SiteverifyApiResult
  } catch {
    // Network error, timeout, or non-JSON body from siteverify. Fail closed.
    return { ok: false, errorCodes: ['siteverify-network-error'] }
  }

  const verifiedHost = typeof result.hostname === 'string' ? result.hostname.trim().toLowerCase() : ''
  if (
    result.success !== true ||
    result.action !== expectedAction ||
    !verifiedHost ||
    !expectedHostnames.has(verifiedHost)
  ) {
    return {
      ok: false,
      errorCodes: Array.isArray(result['error-codes']) && result['error-codes'].length > 0
        ? result['error-codes']
        : ['verification-failed']
    }
  }

  return { ok: true, hostname: verifiedHost }
}

// ---------- Signed First-Party Clearance Pass Cookie ----------

async function importPassKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(`turnstile-pass:${secret}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

export async function signHumanPass(
  scope: TurnstileScope,
  host: string,
  env: AppEnv['Bindings'],
  ttlSeconds = HUMAN_PASS_TTL_SECONDS
): Promise<{ cookieValue: string; expiresAt: string }> {
  const now = Math.floor(Date.now() / 1000)
  const exp = now + ttlSeconds
  const payload: HumanPassPayload = {
    scope,
    host: host.trim().toLowerCase(),
    iat: now,
    exp
  }
  const payloadB64 = toBase64Url(JSON.stringify(payload))
  const key = await importPassKey(getJwtSecret(env))
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64))
  return {
    cookieValue: `${payloadB64}.${toBase64Url(new Uint8Array(sig))}`,
    expiresAt: new Date(exp * 1000).toISOString()
  }
}

export async function verifyHumanPass(
  cookieValue: string,
  expectedScope: TurnstileScope,
  env: AppEnv['Bindings'],
  requestHost?: string
): Promise<HumanPassPayload | null> {
  const parts = cookieValue.split('.')
  if (parts.length !== 2) return null
  const [payloadB64, sigB64] = parts

  try {
    const key = await importPassKey(getJwtSecret(env))
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(sigB64),
      encoder.encode(payloadB64)
    )
    if (!valid) return null

    const parsed = JSON.parse(decoder.decode(fromBase64Url(payloadB64))) as HumanPassPayload
    const now = Math.floor(Date.now() / 1000)
    if (!parsed.exp || parsed.exp < now || parsed.scope !== expectedScope || !parsed.host) {
      return null
    }
    if (requestHost) {
      const normalizedReqHost = requestHost.trim().toLowerCase().split(':')[0]
      if (normalizedReqHost && normalizedReqHost !== parsed.host) {
        return null
      }
    }
    return parsed
  } catch {
    return null
  }
}

export function readCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx <= 0) continue
    const k = part.slice(0, idx).trim()
    if (k === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim())
      } catch {
        return null
      }
    }
  }
  return null
}

export const ADMIN_SESSION_COOKIE_NAME = 'll_admin_session'

export function buildAdminSessionSetCookie(
  c: Context<AppEnv>,
  token: string | null,
  persistent = true
): string {
  const url = new URL(c.req.url)
  const isHttps = url.protocol === 'https:' || c.env.APP_ENV === 'production'
  const attrs = [
    `${ADMIN_SESSION_COOKIE_NAME}=${token ? encodeURIComponent(token) : ''}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax'
  ]
  if (!token) {
    attrs.push('Max-Age=0')
  } else if (persistent) {
    attrs.push('Max-Age=86400')
  }
  if (isHttps) {
    attrs.push('Secure')
  }
  return attrs.join('; ')
}

export function buildHumanPassSetCookie(c: Context<AppEnv>, cookieValue: string): string {
  const url = new URL(c.req.url)
  const isHttps = url.protocol === 'https:' || c.env.APP_ENV === 'production'
  const attrs = [
    `${HUMAN_PASS_COOKIE_NAME}=${encodeURIComponent(cookieValue)}`,
    'Path=/',
    `Max-Age=${HUMAN_PASS_TTL_SECONDS}`,
    'HttpOnly',
    'SameSite=Lax'
  ]
  if (isHttps) {
    attrs.push('Secure')
  }
  return attrs.join('; ')
}
