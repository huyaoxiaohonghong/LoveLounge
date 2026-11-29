import type {
  ApiResponse,
  MoodMatchRequest,
  MoodMatchResponse,
  PortalOverview,
  PublicLoveCardSubmitRequest,
  PublicLoveCardSubmitResponse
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

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {})
    }
  })

  const payload = (await res.json().catch(() => null)) as ApiResponse<T> | null
  if (!res.ok || !payload || payload.code !== 200) {
    throw new Error(payload?.message || `请求失败 (${res.status})`)
  }
  return payload.data
}

export function getPortalOverview() {
  return requestJson<PortalOverview>('/public/portal')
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
    keepalive: true
  }).catch(() => {})
}

export function recordPublicCocktailView(id: number) {
  fetch(`${API_BASE_URL}/public/cocktails/${id}/view`, {
    method: 'POST',
    keepalive: true
  }).catch(() => {})
}
