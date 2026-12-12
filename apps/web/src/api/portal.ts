import type {
  ApiResponse,
  MoodMatchRequest,
  MoodMatchResponse,
  PortalOverview,
  PublicLoveCardSubmitRequest,
  PublicLoveCardSubmitResponse,
  TurnstileStatusResponse
} from '@lovelounge/shared'

export type {
  CocktailBase,
  FlavorType,
  MoodMatchRequest,
  MoodMatchResponse,
  MoodType,
  PortalOverview,
  PortalSiteInfo,
  PortalStats,
  PublicCocktailCreation,
  PublicLoveCard,
  PublicLoveCardSubmitRequest,
  PublicLoveCardSubmitResponse,
  StrengthType
} from '@lovelounge/shared'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export function resolveAssetUrl(url?: string): string {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url
  }
  if (url.startsWith('/api/') && API_BASE_URL.startsWith('http')) {
    const origin = API_BASE_URL.replace(/\/api$/, '')
    return `${origin}${url}`
  }
  return url
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const method = (init?.method || 'GET').toUpperCase()
  const headers = new Headers(init?.headers || undefined)
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }
  // Only set Content-Type when sending a non-FormData body so GET stays a simple request without CORS preflight
  if (init?.body !== undefined && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const maxAttempts = method === 'GET' ? 3 : 1
  let lastError: unknown = null

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        credentials: 'include',
        ...init,
        signal: init?.signal ?? AbortSignal.timeout(15_000),
        method,
        headers
      })

      const payload = (await res.json().catch(() => null)) as ApiResponse<T> | null
      if (!res.ok || !payload || payload.code !== 200) {
        const retryableStatus = method === 'GET' && (res.status === 502 || res.status === 503 || res.status === 504)
        if (retryableStatus && attempt < maxAttempts - 1) {
          await delay(400 * (attempt + 1))
          continue
        }
        throw new Error(payload?.message || `请求失败 (${res.status})`)
      }
      return payload.data
    } catch (err) {
      lastError = err
      const isTimeout = err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')
      const isNetworkError = err instanceof TypeError || isTimeout
      if (isNetworkError && attempt < maxAttempts - 1) {
        await delay(400 * (attempt + 1))
        continue
      }
      if (isTimeout) {
        throw new Error('星河连接响应超时，请稍后重试')
      }
      if (err instanceof TypeError) {
        throw new Error('网络连接受阻或波动，请点击「重新连接」重试（Failed to fetch）')
      }
      throw err
    }
  }

  throw lastError instanceof Error ? lastError : new Error('请求失败')
}

export function getPortalOverview() {
  return requestJson<PortalOverview>('/public/portal')
}

export function getTurnstileStatus(scope: 'web' | 'admin' = 'web') {
  return requestJson<TurnstileStatusResponse>(`/public/turnstile/status?scope=${scope}`, {
    cache: 'no-store'
  })
}

export function verifyTurnstileEntry(token: string, scope: 'web' | 'admin' = 'web') {
  return requestJson<{ verified: boolean; expiresAt: string }>('/public/turnstile/verify', {
    method: 'POST',
    body: JSON.stringify({
      scope,
      'cf-turnstile-response': token
    })
  })
}

export function submitPublicLoveCard(data: PublicLoveCardSubmitRequest) {
  return requestJson<PublicLoveCardSubmitResponse>('/public/love-cards', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export function matchPublicMood(data: MoodMatchRequest) {
  return requestJson<MoodMatchResponse>('/public/mood-match', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export function likePublicLoveCard(id: number) {
  return requestJson<{ likeCount: number }>(`/public/love-cards/${id}/like`, { method: 'POST' })
}

export function likePublicCocktail(id: number) {
  return requestJson<{ likeCount: number }>(`/public/cocktails/${id}/like`, { method: 'POST' })
}

export function recordPublicLoveCardView(id: number) {
  fetch(`${API_BASE_URL}/public/love-cards/${id}/view`, {
    method: 'POST',
    credentials: 'include',
    keepalive: true
  }).catch(() => {})
}

export function recordPublicCocktailView(id: number) {
  fetch(`${API_BASE_URL}/public/cocktails/${id}/view`, {
    method: 'POST',
    credentials: 'include',
    keepalive: true
  }).catch(() => {})
}
