// Shared Cloudflare Turnstile loader re-export + Admin runtime state & entry verification API

import { reactive } from 'vue'
import { API_BASE_URL } from '@/utils/request'

export { loadTurnstileApi, type TurnstileApi, type TurnstileRenderOptions } from '@lovelounge/ui/turnstile'

export interface TurnstileStatusPayload {
  enabled: boolean
  verified: boolean
  sitekey: string
  expiresAt?: string | null
}

export const turnstileState = reactive({
  enabled: false,
  verified: false,
  sitekey: (import.meta.env.VITE_TURNSTILE_SITEKEY || '').trim()
})

export async function getAdminTurnstileStatus(): Promise<TurnstileStatusPayload> {
  const res = await fetch(`${API_BASE_URL}/public/turnstile/status?scope=admin`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: { Accept: 'application/json' }
  })
  const payload = (await res.json().catch(() => null)) as {
    code?: number
    message?: string
    data?: TurnstileStatusPayload
  } | null
  if (!res.ok || !payload || payload.code !== 200 || !payload.data) {
    throw new Error(payload?.message || `安全状态检查失败 (${res.status})`)
  }
  return payload.data
}

export async function verifyAdminTurnstileEntry(token: string): Promise<{ verified: boolean }> {
  const res = await fetch(`${API_BASE_URL}/public/turnstile/verify`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      scope: 'admin',
      'cf-turnstile-response': token
    })
  })
  const payload = (await res.json().catch(() => null)) as {
    code?: number
    message?: string
    data?: { verified: boolean }
  } | null
  if (!res.ok || !payload || payload.code !== 200 || !payload.data?.verified) {
    throw new Error(payload?.message || '人机安全验证失败，请重试')
  }
  return payload.data
}
