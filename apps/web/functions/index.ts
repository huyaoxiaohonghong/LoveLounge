// Cloudflare Pages Function: Dynamic Open Graph & SEO metadata for deep-linked ?card=ID & ?cocktail=ID shares
// Passes normal visits straight through with zero overhead; uses streaming HTMLRewriter for shared links.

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
  next: () => Promise<Response>
}

interface PortalCardSummary {
  id: number
  recipientName: string
  content: string
  senderName: string
}

interface PortalCocktailSummary {
  id: number
  name: string
  description: string
  baseName: string
  alcoholContent: number
  imageUrl: string
  creatorName: string
}

interface PortalPayload {
  code: number
  data?: {
    site?: { name?: string }
    loveCards?: PortalCardSummary[]
    cocktails?: PortalCocktailSummary[]
  }
}

declare class HTMLRewriter {
  on(
    selector: string,
    handlers: {
      element?: (element: {
        setAttribute: (name: string, value: string) => void
        setInnerContent: (content: string) => void
        append: (content: string, options?: { html?: boolean }) => void
      }) => void
    }
  ): HTMLRewriter
  transform(response: Response): Response
}

const DEFAULT_API_BASE = 'https://lovelounge-api.huyaoxiaohonghong.workers.dev/api'

function escapeAttr(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function resolveAbsoluteImageUrl(imageUrl: string, siteOrigin: string): string {
  if (!imageUrl) return ''
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) return imageUrl
  if (imageUrl.startsWith('/api/')) {
    return `${siteOrigin.replace(/\/$/, '')}${imageUrl}`
  }
  return ''
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url)
  const cardId = Number(url.searchParams.get('card'))
  const cocktailId = Number(url.searchParams.get('cocktail'))

  const hasCard = Number.isInteger(cardId) && cardId > 0
  const hasCocktail = Number.isInteger(cocktailId) && cocktailId > 0
  if (!hasCard && !hasCocktail) {
    return context.next()
  }

  const apiBase = (context.env?.API_BASE_URL || DEFAULT_API_BASE).replace(/\/$/, '')
  const portalPromise = context.env?.API
    ? context.env.API.fetch(
        new Request(`${url.origin}/api/public/portal`, {
          headers: { Accept: 'application/json' }
        })
      )
    : fetch(`${apiBase}/public/portal`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(3000)
      })

  const [baseResponse, portalData] = await Promise.all([
    context.next(),
    portalPromise
      .then((r) => (r.ok ? (r.json() as Promise<PortalPayload>) : null))
      .catch(() => null)
  ])

  const data = portalData?.code === 200 ? portalData.data : null
  if (!data) {
    return baseResponse
  }

  const siteName = data.site?.name || 'LoveLounge'
  let title = ''
  let description = ''
  let ogImage = ''
  let tag = ''

  if (hasCard) {
    const card = (data.loveCards || []).find((c) => c.id === cardId)
    if (card) {
      const toLabel = card.recipientName ? `致 ${card.recipientName}` : '致远方的你'
      title = `${toLabel} · ${siteName} 恋与酒歌`
      const excerpt = card.content.length > 96 ? `${card.content.slice(0, 96)}…` : card.content
      description = `“${excerpt}” —— ${card.senderName} · 来自 ${siteName} 公开星空信笺墙`
      tag = `card-${card.id}`
    }
  } else if (hasCocktail) {
    const drink = (data.cocktails || []).find((d) => d.id === cocktailId)
    if (drink) {
      title = `${drink.name}（${drink.baseName}特调）· ${siteName} 恋与酒歌`
      const excerpt = drink.description || `${drink.baseName} ${drink.alcoholContent}% ABV 原创深夜特调配方`
      description = `${excerpt} · 调酒师 ${drink.creatorName} 呈献`
      ogImage = resolveAbsoluteImageUrl(drink.imageUrl, url.origin)
      tag = `cocktail-${drink.id}`
    }
  }

  if (!title) {
    return baseResponse
  }

  const canonicalUrl = `${url.origin}/?${hasCard ? `card=${cardId}` : `cocktail=${cocktailId}`}`
  const headers = new Headers(baseResponse.headers)
  headers.set('X-OG-Enhanced', tag)
  headers.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')

  const rewritten = new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(title)
      }
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute('content', description)
      }
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', title)
      }
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', description)
      }
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute('content', canonicalUrl)
      }
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute('content', title)
      }
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute('content', description)
      }
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute('href', canonicalUrl)
      }
    })
    .on('head', {
      element(el) {
        if (ogImage) {
          el.append(`<meta property="og:image" content="${escapeAttr(ogImage)}" />`, { html: true })
        }
      }
    })
    .transform(new Response(baseResponse.body, { status: baseResponse.status, headers }))

  return rewritten
}
