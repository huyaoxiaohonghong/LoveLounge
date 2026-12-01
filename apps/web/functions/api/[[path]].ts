// Cloudflare Pages Function: Same-origin /api/* proxy to lovelounge-api Worker
// Uses zero-hop Service Binding (env.API) in production, with edge HTTPS fallback.
// Eliminates browser-side *.workers.dev reachability issues and cross-origin CORS preflights.

interface ServiceFetcher {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
}

interface PagesEnv {
  API?: ServiceFetcher
  API_ORIGIN?: string
}

interface PagesContext {
  request: Request
  env: PagesEnv
}

const DEFAULT_API_ORIGIN = 'https://lovelounge-api.huyaoxiaohonghong.workers.dev'

export async function onRequest(context: PagesContext): Promise<Response> {
  const incoming = context.request

  // Primary path: direct Cloudflare Service Binding (no public DNS / TLS hop)
  if (context.env?.API) {
    return context.env.API.fetch(incoming)
  }

  // Fallback path: edge-to-edge HTTPS proxy inside Cloudflare's backbone
  const incomingUrl = new URL(incoming.url)
  const upstreamOrigin = (context.env?.API_ORIGIN || DEFAULT_API_ORIGIN).replace(/\/$/, '')
  const upstreamUrl = `${upstreamOrigin}${incomingUrl.pathname}${incomingUrl.search}`

  const headers = new Headers(incoming.headers)
  headers.delete('host')
  headers.set('X-Forwarded-Host', incomingUrl.hostname)
  const clientIp = incoming.headers.get('CF-Connecting-IP')
  if (clientIp && !headers.has('X-Forwarded-For')) {
    headers.set('X-Forwarded-For', clientIp)
  }

  const method = incoming.method.toUpperCase()
  const hasBody = method !== 'GET' && method !== 'HEAD'

  const upstreamResponse = await fetch(upstreamUrl, {
    method,
    headers,
    body: hasBody ? incoming.body : undefined,
    redirect: 'manual'
  })

  return new Response(upstreamResponse.body, {
    status: upstreamResponse.status,
    statusText: upstreamResponse.statusText,
    headers: upstreamResponse.headers
  })
}
