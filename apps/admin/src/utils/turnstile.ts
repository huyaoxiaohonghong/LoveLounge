// Explicit Cloudflare Turnstile loader, shared runtime state & entry verification API for Admin Console

import { reactive } from 'vue'
import { API_BASE_URL } from '@/utils/request'

export interface TurnstileRenderOptions {
  sitekey: string
  action?: string
  theme?: 'light' | 'dark' | 'auto'
  language?: string
  size?: 'normal' | 'compact' | 'flexible'
  callback?: (token: string) => void
  'expired-callback'?: () => void
  'error-callback'?: (errorCode?: string) => void
  'timeout-callback'?: () => void
}

export interface TurnstileApi {
  render: (container: HTMLElement | string, options: TurnstileRenderOptions) => string
  reset: (widgetId?: string) => void
  remove: (widgetId?: string) => void
  getResponse: (widgetId?: string) => string | undefined
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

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

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let loadPromise: Promise<TurnstileApi> | null = null

export function loadTurnstileApi(timeoutMs = 15_000): Promise<TurnstileApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Turnstile requires a browser environment'))
  }
  if (window.turnstile) {
    return Promise.resolve(window.turnstile)
  }
  if (loadPromise) {
    return loadPromise
  }

  loadPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-cf-turnstile-script="true"]'
    )
    if (existing) {
      existing.remove()
    }

    let settled = false
    const timer = window.setTimeout(() => {
      if (settled) return
      settled = true
      loadPromise = null
      reject(new Error('Cloudflare 安全组件加载超时，请检查网络后重试'))
    }, timeoutMs)

    const script = document.createElement('script')
    script.src = TURNSTILE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.dataset.cfTurnstileScript = 'true'

    script.onload = () => {
      if (settled) return
      if (window.turnstile) {
        settled = true
        window.clearTimeout(timer)
        resolve(window.turnstile)
      } else {
        const pollStart = Date.now()
        const poll = window.setInterval(() => {
          if (settled) {
            window.clearInterval(poll)
            return
          }
          if (window.turnstile) {
            settled = true
            window.clearInterval(poll)
            window.clearTimeout(timer)
            resolve(window.turnstile)
          } else if (Date.now() - pollStart > 4000) {
            settled = true
            window.clearInterval(poll)
            window.clearTimeout(timer)
            loadPromise = null
            reject(new Error('Cloudflare 安全组件初始化失败，请点击重试'))
          }
        }, 60)
      }
    }

    script.onerror = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      loadPromise = null
      reject(new Error('无法加载 Cloudflare Turnstile 安全组件，请检查网络后重试'))
    }

    document.head.appendChild(script)
  })

  return loadPromise
}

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
