const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i

/**
 * Factory for resolving R2 proxy asset URLs (/api/r2/...) across same-origin or
 * cross-origin deployments while rejecting dangerous URI schemes (javascript:, data:text/html, //).
 */
export function createResolveAssetUrl(apiBaseUrl: string): (url?: string) => string {
  const normalizedBase = apiBaseUrl.replace(/\/$/, '')
  const origin = normalizedBase.startsWith('http') ? normalizedBase.replace(/\/api$/, '') : ''

  return function resolveAssetUrl(url?: string): string {
    const trimmed = url?.trim() ?? ''
    if (!trimmed) return ''
    if (/^https?:\/\//i.test(trimmed) || /^blob:/i.test(trimmed)) {
      return trimmed
    }
    if (/^data:/i.test(trimmed)) {
      return SAFE_DATA_IMAGE_RE.test(trimmed) ? trimmed : ''
    }
    if (trimmed.startsWith('//')) {
      return ''
    }
    if (trimmed.startsWith('/api/') && origin) {
      return `${origin}${trimmed}`
    }
    if (trimmed.startsWith('/')) {
      return trimmed
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      return ''
    }
    return trimmed
  }
}
