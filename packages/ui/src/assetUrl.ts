/**
 * Factory for resolving Cloudflare Workers R2 proxy asset URLs (/api/r2/...)
 * across same-origin or cross-origin Pages deployments.
 */
export function createResolveAssetUrl(apiBaseUrl: string): (url?: string) => string {
  const normalizedBase = apiBaseUrl.replace(/\/$/, '')
  const origin = normalizedBase.startsWith('http') ? normalizedBase.replace(/\/api$/, '') : ''

  return function resolveAssetUrl(url?: string): string {
    if (!url) return ''
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
      return url
    }
    if (url.startsWith('/api/') && origin) {
      return `${origin}${url}`
    }
    return url
  }
}
