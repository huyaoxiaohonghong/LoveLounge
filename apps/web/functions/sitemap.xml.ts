// Cloudflare Pages Function: Dynamic XML Sitemap for public cards & cocktails

interface ServiceFetcher {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
}

interface PagesEnv {
  API?: ServiceFetcher
  API_BASE_URL?: string
}

interface PagesContext {
  request: Request
  env: PagesEnv
}

interface SitemapPortalPayload {
  code: number
  data?: {
    loveCards?: Array<{ id: number; createTime?: string }>
    cocktails?: Array<{ id: number; createTime?: string }>
  }
}

const DEFAULT_API_BASE = 'https://lovelounge-api.huyaoxiaohonghong.workers.dev/api'

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function toIsoDate(raw?: string): string | null {
  if (!raw) return null
  const match = raw.match(/^\d{4}-\d{2}-\d{2}/)
  return match ? match[0] : null
}

function renderUrlEntry(loc: string, changefreq: string, priority: string, lastmod?: string | null): string {
  const lastmodTag = lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : ''
  return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmodTag}\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const siteOrigin = new URL(context.request.url).origin.replace(/\/$/, '')
  const apiBase = (context.env?.API_BASE_URL || DEFAULT_API_BASE).replace(/\/$/, '')

  let portalData: SitemapPortalPayload | null = null
  try {
    const resp = context.env?.API
      ? await context.env.API.fetch(
          new Request(`${siteOrigin}/api/public/portal`, {
            headers: { Accept: 'application/json' }
          })
        )
      : await fetch(`${apiBase}/public/portal`, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(3000)
        })
    if (resp.ok) {
      portalData = (await resp.json()) as SitemapPortalPayload
    }
  } catch {
    portalData = null
  }

  const entries: string[] = [renderUrlEntry(`${siteOrigin}/`, 'daily', '1.0')]
  if (portalData?.code === 200 && portalData.data) {
    for (const card of portalData.data.loveCards ?? []) {
      entries.push(
        renderUrlEntry(`${siteOrigin}/?card=${card.id}`, 'weekly', '0.7', toIsoDate(card.createTime))
      )
    }
    for (const drink of portalData.data.cocktails ?? []) {
      entries.push(
        renderUrlEntry(
          `${siteOrigin}/?cocktail=${drink.id}`,
          'weekly',
          '0.8',
          toIsoDate(drink.createTime)
        )
      )
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=600'
    }
  })
}
