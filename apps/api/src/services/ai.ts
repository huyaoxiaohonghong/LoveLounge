import type { AIModelInfo, CocktailCreation, OptimizeMessageStyle } from '@lovelounge/shared'
import type { Bindings } from '../types/env'
import { decryptSecret, encryptSecret, getEncryptionKey, maskApiKey, redactSecrets } from '../lib/crypto'
import { CACHE_KEYS, kvDelete, kvGetJson, kvSetJson } from '../lib/cache'
import { saveGeneratedImageToR2 } from './r2'

interface RawAIConfigRow {
  id: number
  config_type: string
  config_mode: string
  base_url: string
  api_key: string
  model: string
  enabled: number
}

interface RawOAuthRow {
  id: number
  user_id: number
  access_token: string
  refresh_token: string
  expires_at: string | null
  email: string
  name: string
  picture: string
  text_model: string
  image_model: string
  enabled: number
}

const AI_FETCH_TIMEOUT_MS = 30_000

const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /\.localhost$/i,
  /^instance-data$/i,
  /^metadata\.goog$/i,
  /^metadata\.google\.internal$/i,
  /\.internal$/i,
  /\.local$/i,
  /\.home\.arpa$/i,
  /\.lan$/i
]

function isBlockedIpv4(a: number, b: number, c: number, d: number): boolean {
  if ([a, b, c, d].some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 100 && b >= 64 && b <= 127) return true // CGNAT 100.64.0.0/10
  if (a === 169 && b === 254) return true // Link-local & cloud metadata 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true // Private 172.16.0.0/12
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true // IETF / TEST-NET-1
  if (a === 192 && b === 168) return true // Private 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true // Benchmark 198.18.0.0/15
  if (a === 198 && b === 51 && c === 100) return true // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true // TEST-NET-3
  if (a >= 224) return true // Multicast & reserved 224.0.0.0/4, 240.0.0.0/4
  return false
}

function isBlockedIpv6(rawBracketed: string): boolean {
  const ipv6 = rawBracketed.replace(/^\[|\]$/g, '').toLowerCase()
  if (!ipv6 || ipv6.includes('%')) return true
  if (ipv6 === '::' || ipv6 === '::1' || /^(0+:){7}0*[01]$/.test(ipv6)) return true
  if (/^(0*:){0,5}ffff:/i.test(ipv6) || ipv6.startsWith('::ffff:')) return true
  if (
    /^64:ff9b:/.test(ipv6) || // NAT64
    /^100::/.test(ipv6) || // Discard-only
    /^2001:0?db8:/.test(ipv6) || // Documentation
    /^2001:0?:/.test(ipv6) || // Teredo
    /^2001:10:/.test(ipv6) || // ORCHID
    /^2002:/.test(ipv6) || // 6to4
    /^f[cd][0-9a-f]{2}:/.test(ipv6) || // Unique-local fc00::/7
    /^fe[89ab][0-9a-f]:/.test(ipv6) || // Link-local fe80::/10
    /^ff[0-9a-f]{2}:/.test(ipv6) // Multicast ff00::/8
  ) {
    return true
  }
  return false
}

export function normalizeAndValidateUrl(
  url: string,
  options?: { requireHttps?: boolean }
): string {
  const trimmed = url.trim()
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error('无效的 API Base URL 格式')
  }
  if (parsed.username || parsed.password) {
    throw new Error('API URL 禁止包含内嵌账号密码凭据')
  }
  if (options?.requireHttps) {
    if (parsed.protocol !== 'https:') {
      throw new Error('正式环境外部接口仅允许 HTTPS 协议')
    }
  } else if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('API Base URL 仅支持 http 或 https 协议')
  }

  const host = parsed.hostname.toLowerCase().replace(/\.+$/, '')
  if (!host || BLOCKED_HOST_PATTERNS.some((re) => re.test(host))) {
    throw new Error('禁止访问内网或本地元数据地址')
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4Match) {
    const [, s1, s2, s3, s4] = ipv4Match
    if (isBlockedIpv4(Number(s1), Number(s2), Number(s3), Number(s4))) {
      throw new Error('禁止访问内网、保留网段或本地元数据地址')
    }
  } else if (host.startsWith('[') || host.includes(':')) {
    if (isBlockedIpv6(host)) {
      throw new Error('禁止访问内网、保留 IPv6 网段或本地回环地址')
    }
  }

  return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed
}

function isGoogleNativeUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr)
    const host = parsed.hostname.toLowerCase()
    return (
      (host === 'generativelanguage.googleapis.com' || host.endsWith('.googleapis.com')) &&
      !parsed.pathname.includes('/openai')
    )
  } catch {
    return false
  }
}

function fetchWithTimeout(
  input: string,
  init?: RequestInit,
  timeoutMs = AI_FETCH_TIMEOUT_MS
): Promise<Response> {
  return fetch(input, {
    ...init,
    redirect: 'error',
    signal: AbortSignal.timeout(timeoutMs)
  })
}

async function getRawAIConfig(env: Bindings, type: 'text' | 'image'): Promise<RawAIConfigRow | null> {
  return env.DB.prepare('SELECT * FROM ai_config WHERE config_type = ? LIMIT 1')
    .bind(type)
    .first<RawAIConfigRow>()
}

async function getDecryptedAIConfig(env: Bindings, type: 'text' | 'image') {
  const row = await getRawAIConfig(env, type)
  if (!row) return { baseUrl: '', apiKey: '', model: '' }
  const keyMaterial = getEncryptionKey(env)
  const apiKey = row.api_key ? await decryptSecret(row.api_key, keyMaterial).catch(() => '') : ''
  return {
    baseUrl: row.base_url || '',
    apiKey,
    model: row.model || ''
  }
}

export async function getPublicAIConfigs(env: Bindings) {
  const [textRow, imageRow, textModels, imageModels] = await Promise.all([
    getRawAIConfig(env, 'text'),
    getRawAIConfig(env, 'image'),
    kvGetJson<AIModelInfo[]>(env.CACHE, CACHE_KEYS.aiModels('text')),
    kvGetJson<AIModelInfo[]>(env.CACHE, CACHE_KEYS.aiModels('image'))
  ])

  const keyMaterial = getEncryptionKey(env)
  const textKey = textRow?.api_key ? await decryptSecret(textRow.api_key, keyMaterial).catch(() => '') : ''
  const imageKey = imageRow?.api_key ? await decryptSecret(imageRow.api_key, keyMaterial).catch(() => '') : ''

  return {
    text: {
      baseUrl: textRow?.base_url ?? '',
      apiKey: maskApiKey(textKey),
      model: textRow?.model ?? '',
      models: textModels ?? []
    },
    image: {
      baseUrl: imageRow?.base_url ?? '',
      apiKey: maskApiKey(imageKey),
      model: imageRow?.model ?? '',
      models: imageModels ?? []
    }
  }
}

export async function saveAIConfig(
  env: Bindings,
  params: { type: 'text' | 'image'; baseUrl: string; apiKey?: string; model?: string }
) {
  const existing = await getRawAIConfig(env, params.type)
  const keyMaterial = getEncryptionKey(env)

  let encryptedKey = existing?.api_key ?? ''
  if (params.apiKey !== undefined && params.apiKey !== '' && !params.apiKey.includes('***')) {
    encryptedKey = await encryptSecret(params.apiKey, keyMaterial)
  }

  const rawBaseUrl = params.baseUrl?.trim() || existing?.base_url || ''
  const baseUrl = rawBaseUrl
    ? normalizeAndValidateUrl(rawBaseUrl, { requireHttps: env.APP_ENV === 'production' })
    : ''
  const model = params.model?.trim() || existing?.model || ''

  if (!existing) {
    await env.DB.prepare(
      `INSERT INTO ai_config (config_type, config_mode, base_url, api_key, model, enabled)
       VALUES (?, 'api_key', ?, ?, ?, 1)`
    )
      .bind(params.type, baseUrl, encryptedKey, model)
      .run()
  } else {
    await env.DB.prepare(
      `UPDATE ai_config
       SET base_url = ?, api_key = ?, model = ?, update_time = datetime('now')
       WHERE config_type = ?`
    )
      .bind(baseUrl, encryptedKey, model, params.type)
      .run()
  }

  await kvDelete(env.CACHE, CACHE_KEYS.aiModels(params.type))
}

export async function testAIConnection(
  env: Bindings,
  params: { type: 'text' | 'image'; baseUrl: string; apiKey?: string }
): Promise<{ success: boolean; models: AIModelInfo[]; message: string }> {
  if (!params.baseUrl?.trim()) {
    return { success: false, models: [], message: 'URL 不能为空' }
  }

  let normalized: string
  try {
    normalized = normalizeAndValidateUrl(params.baseUrl, {
      requireHttps: env.APP_ENV === 'production'
    })
  } catch (err) {
    return { success: false, models: [], message: err instanceof Error ? err.message : 'URL 无效' }
  }

  let effectiveKey = params.apiKey ?? ''
  if (!effectiveKey || effectiveKey.includes('***')) {
    const saved = await getDecryptedAIConfig(env, params.type)
    const savedOrigin = saved.baseUrl
      ? new URL(
          normalizeAndValidateUrl(saved.baseUrl, {
            requireHttps: env.APP_ENV === 'production'
          })
        ).origin
      : ''
    const nextOrigin = new URL(normalized).origin
    if (!savedOrigin || savedOrigin !== nextOrigin) {
      return {
        success: false,
        models: [],
        message: '更换 API Base URL 时请重新提供 API Key，不能复用已保存密钥'
      }
    }
    effectiveKey = saved.apiKey
  }

  const isGoogleNative = isGoogleNativeUrl(normalized)
  const url = isGoogleNative && effectiveKey
    ? `${normalized}/models?key=${encodeURIComponent(effectiveKey)}`
    : `${normalized}/models`

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (!isGoogleNative && effectiveKey) {
    headers.Authorization = `Bearer ${effectiveKey}`
  }

  try {
    const resp = await fetchWithTimeout(url, { method: 'GET', headers })
    if (!resp.ok) {
      const errText = await resp.text().catch(() => resp.statusText)
      return {
        success: false,
        models: [],
        message: `HTTP ${resp.status}: ${redactSecrets(errText).slice(0, 200)}`
      }
    }

    const body = (await resp.json()) as {
      models?: Array<{ name?: string; id?: string; displayName?: string; description?: string }>
      data?: Array<{ id?: string; name?: string; description?: string }>
    }

    const rawList: Array<{ name?: string; id?: string; displayName?: string; description?: string }> =
      body.models ?? body.data ?? []
    const models: AIModelInfo[] = rawList
      .map((item) => {
        let id = item.name || item.id || ''
        if (id.startsWith('models/')) id = id.slice(7)
        const displayName = typeof item.displayName === 'string' && item.displayName ? item.displayName : id
        return {
          id,
          name: displayName,
          description: item.description
        }
      })
      .filter((m) => Boolean(m.id))

    await kvSetJson(env.CACHE, CACHE_KEYS.aiModels(params.type), models, 3600)

    return {
      success: true,
      models,
      message: `连接成功，获取到 ${models.length} 个模型`
    }
  } catch (err) {
    return {
      success: false,
      models: [],
      message: err instanceof Error ? redactSecrets(err.message) : '连接失败'
    }
  }
}

// ---------- OAuth Token Helper (auto-refresh support) ----------

export async function getValidOAuthToken(
  env: Bindings,
  userId: number
): Promise<{ accessToken: string; textModel: string; imageModel: string } | null> {
  const row = await env.DB.prepare('SELECT * FROM gemini_oauth_config WHERE user_id = ? AND enabled = 1 LIMIT 1')
    .bind(userId)
    .first<RawOAuthRow>()
  if (!row || !row.access_token) return null

  const keyMaterial = getEncryptionKey(env)
  let accessToken = await decryptSecret(row.access_token, keyMaterial)
  const refreshToken = row.refresh_token ? await decryptSecret(row.refresh_token, keyMaterial) : ''

  // Auto-refresh if expired or expiring within 60s
  const expiresMs = row.expires_at ? Date.parse(row.expires_at) : 0
  if (expiresMs && expiresMs - Date.now() < 60_000 && refreshToken && env.GOOGLE_CLIENT_ID) {
    const tokenParams = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    })
    if (env.GOOGLE_CLIENT_SECRET) {
      tokenParams.set('client_secret', env.GOOGLE_CLIENT_SECRET)
    }

    try {
      const resp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenParams,
        signal: AbortSignal.timeout(15_000)
      })
      if (resp.ok) {
        const data = (await resp.json()) as { access_token: string; expires_in?: number }
        accessToken = data.access_token
        const newExpiresAt = new Date(Date.now() + (data.expires_in ?? 3600) * 1000).toISOString()
        const encAccess = await encryptSecret(accessToken, keyMaterial)
        await env.DB.prepare(
          `UPDATE gemini_oauth_config SET access_token = ?, expires_at = ?, update_time = datetime('now') WHERE id = ?`
        )
          .bind(encAccess, newExpiresAt, row.id)
          .run()
      } else if (expiresMs < Date.now()) {
        return null
      }
    } catch {
      if (expiresMs < Date.now()) return null
    }
  }

  return {
    accessToken,
    textModel: row.text_model || 'gemini-2.5-flash',
    imageModel: row.image_model || 'imagen-3.0-generate-002'
  }
}

// ---------- Chat Completion (OpenAI compatible / Gemini native / OAuth Bearer) ----------

export async function runTextCompletion(
  env: Bindings,
  userId: number,
  systemPrompt: string,
  userMessage: string,
  timeoutMs = AI_FETCH_TIMEOUT_MS
): Promise<{ text: string; model: string }> {
  const cfg = await getDecryptedAIConfig(env, 'text')

  // Priority 1: Configured custom API endpoint
  if (cfg.baseUrl) {
    const normalized = normalizeAndValidateUrl(cfg.baseUrl, {
      requireHttps: env.APP_ENV === 'production'
    })
    const model = cfg.model || 'gpt-4o-mini'
    const isGoogleNative = isGoogleNativeUrl(normalized)

    if (isGoogleNative) {
      const url = `${normalized}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`
      const resp = await fetchWithTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userMessage }] }],
            generationConfig: { temperature: 0.7 }
          })
        },
        timeoutMs
      )
      if (!resp.ok) {
        throw new Error(`Gemini API 错误 (${resp.status}): ${redactSecrets(await resp.text()).slice(0, 200)}`)
      }
      const body = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
      }
      const text = body.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
      if (!text) throw new Error('Gemini API 未返回文本内容')
      return { text, model }
    }

    // OpenAI compatible
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`
    const resp = await fetchWithTimeout(
      `${normalized}/chat/completions`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.7,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage }
          ]
        })
      },
      timeoutMs
    )
    if (!resp.ok) {
      throw new Error(`文本 API 错误 (${resp.status}): ${redactSecrets(await resp.text()).slice(0, 200)}`)
    }
    const body = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const text = body.choices?.[0]?.message?.content?.trim()
    if (!text) throw new Error('文本 API 未返回有效内容')
    return { text, model }
  }

  // Priority 2: Google OAuth Bearer Token (via REST, NOT GoogleGenerativeAI API-key constructor)
  const oauth = await getValidOAuthToken(env, userId)
  if (oauth) {
    const model = oauth.textModel
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${oauth.accessToken}`
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userMessage }] }],
          generationConfig: { temperature: 0.7 }
        }),
        signal: AbortSignal.timeout(timeoutMs)
      }
    )
    if (!resp.ok) {
      throw new Error(`Gemini OAuth API 错误 (${resp.status}): ${redactSecrets(await resp.text()).slice(0, 200)}`)
    }
    const body = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }
    const text = body.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
    if (!text) throw new Error('Gemini OAuth API 未返回文本内容')
    return { text, model }
  }

  throw new Error('请先在「系统设置 -> AI API配置」中配置文本生成 API 或完成 Google OAuth 授权')
}

// ---------- Love Card Style Optimization ----------

const STYLE_PROMPTS: Record<OptimizeMessageStyle, string> = {
  ancient: '古风（使用古典诗词风格，引用月下相思、执手相望等典雅意象）',
  romantic: '浪漫（使用唯美浪漫的现代语言，营造甜蜜温馨氛围）',
  sweet: '甜蜜（使用可爱俏皮的口吻，带有轻松撒娇感）',
  literary: '文艺（使用富有哲理和电影感的文艺表达）',
  humorous: '幽默（使用诙谐机智的方式表达爱意，让人会心一笑）',
  poetic: '诗意（改写成一首韵律优美的现代短诗或词）'
}

export async function optimizeLoveMessage(
  env: Bindings,
  userId: number,
  message: string,
  style: OptimizeMessageStyle
): Promise<{ optimizedMessage: string; originalMessage: string; model: string }> {
  const styleDesc = STYLE_PROMPTS[style] || STYLE_PROMPTS.romantic
  const systemPrompt = [
    `你是一位专业的恋爱留言优化师。请将用户的恋爱留言按照「${styleDesc}」风格进行优化改写。`,
    '要求：',
    '1. 保留原意，提升表达的美感和情感深度；',
    '2. 控制在 50-150 字之间；',
    '3. 直接输出优化后的内容，不要添加任何多余解释或引号。'
  ].join('\n')

  const { text, model } = await runTextCompletion(env, userId, systemPrompt, `请优化这段恋爱留言：${message}`)
  return {
    optimizedMessage: text,
    originalMessage: message,
    model
  }
}

// ---------- Image Generation + Cloudflare R2 Storage ----------

export async function callImageGenerationApi(
  env: Bindings,
  userId: number,
  prompt: string
): Promise<{ rawImage: string; model: string }> {
  const cfg = await getDecryptedAIConfig(env, 'image')

  if (cfg.baseUrl) {
    const normalized = normalizeAndValidateUrl(cfg.baseUrl, {
      requireHttps: env.APP_ENV === 'production'
    })
    const model = cfg.model || 'dall-e-3'
    const isGoogleNative = isGoogleNativeUrl(normalized)

    if (isGoogleNative) {
      const url = `${normalized}/models/${encodeURIComponent(model)}:predict?key=${encodeURIComponent(cfg.apiKey)}`
      const resp = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: '1:1' }
        })
      })
      if (!resp.ok) {
        throw new Error(`Imagen API 错误 (${resp.status}): ${redactSecrets(await resp.text()).slice(0, 200)}`)
      }
      const body = (await resp.json()) as {
        predictions?: Array<{ bytesBase64Encoded?: string }>
      }
      const b64 = body.predictions?.[0]?.bytesBase64Encoded
      if (!b64) throw new Error('Imagen API 未返回图片数据')
      return { rawImage: `data:image/png;base64,${b64}`, model }
    }

    // OpenAI compatible /images/generations
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`
    const resp = await fetchWithTimeout(`${normalized}/images/generations`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        prompt,
        n: 1,
        size: '1024x1024'
      })
    })
    if (!resp.ok) {
      throw new Error(`图片 API 错误 (${resp.status}): ${redactSecrets(await resp.text()).slice(0, 200)}`)
    }
    const body = (await resp.json()) as {
      data?: Array<{ url?: string; b64_json?: string }>
    }
    const item = body.data?.[0]
    if (item?.b64_json) {
      return { rawImage: `data:image/png;base64,${item.b64_json}`, model }
    }
    if (item?.url) {
      const safeUrl = normalizeAndValidateUrl(item.url, {
        requireHttps: env.APP_ENV === 'production'
      })
      return { rawImage: safeUrl, model }
    }
    throw new Error('图片 API 未返回有效图片')
  }

  // Fallback to Google OAuth Imagen
  const oauth = await getValidOAuthToken(env, userId)
  if (oauth) {
    const model = oauth.imageModel
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:predict`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${oauth.accessToken}`
        },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: '1:1' }
        }),
        signal: AbortSignal.timeout(AI_FETCH_TIMEOUT_MS)
      }
    )
    if (!resp.ok) {
      throw new Error(`Imagen OAuth API 错误 (${resp.status}): ${redactSecrets(await resp.text()).slice(0, 200)}`)
    }
    const body = (await resp.json()) as {
      predictions?: Array<{ bytesBase64Encoded?: string }>
    }
    const b64 = body.predictions?.[0]?.bytesBase64Encoded
    if (!b64) throw new Error('Imagen OAuth API 未返回图片数据')
    return { rawImage: `data:image/png;base64,${b64}`, model }
  }

  throw new Error('请先在「系统设置 -> AI API配置」中配置图片生成 API')
}

export async function generateCocktailArtwork(
  env: Bindings,
  userId: number,
  creation: Partial<CocktailCreation>
): Promise<{ imageUrl: string; prompt: string }> {
  const start = Date.now()
  const name = creation.name?.trim() || 'Signature Cocktail'

  // 1. Build rich recipe description from D1
  const parts: string[] = [`Cocktail Name: ${name}`]
  if (creation.description) parts.push(`Story: ${creation.description}`)

  if (creation.baseId) {
    const base = await env.DB.prepare('SELECT name, name_en, color FROM cocktail_base WHERE id = ?')
      .bind(creation.baseId)
      .first<{ name: string; name_en: string; color: string }>()
    if (base) {
      parts.push(`Base Spirit: ${base.name} (${base.name_en}), color ${base.color}`)
    }
  }

  if (creation.ingredients && creation.ingredients.length > 0) {
    const ids = creation.ingredients.map((i) => i.id).filter((id) => Number.isInteger(id))
    if (ids.length > 0) {
      const placeholders = ids.map(() => '?').join(',')
      const rows = await env.DB.prepare(
        `SELECT id, name, name_en FROM cocktail_ingredient WHERE id IN (${placeholders})`
      )
        .bind(...ids)
        .all<{ id: number; name: string; name_en: string }>()
      const map = new Map(rows.results.map((r) => [r.id, r]))
      const list = creation.ingredients
        .map((item) => {
          const info = map.get(item.id)
          return info ? `${info.name}(${info.name_en}) ${item.amount}${item.unit}` : null
        })
        .filter(Boolean)
      if (list.length > 0) parts.push(`Ingredients: ${list.join(', ')}`)
    }
  }

  const inputDescription = parts.join('\n')
  let imagePrompt = `Professional studio cocktail photography of "${name}", crystal glass, layered vibrant colors, romantic moody bar lighting, cinematic bokeh, 8k`
  let textModel = ''
  let imageModel = ''

  try {
    // 2. Ask Text LLM to enrich visual prompt (best-effort fallback if only image API configured)
    try {
      const promptRes = await runTextCompletion(
        env,
        userId,
        'You are a luxury cocktail photographer. Convert the cocktail recipe into a single concise, vivid English image generation prompt focusing on glassware, liquid color gradients, garnish, lighting, and romantic night-bar atmosphere. Output ONLY the prompt.',
        inputDescription
      )
      imagePrompt = promptRes.text
      textModel = promptRes.model
    } catch {
      // Keep default structured English prompt
    }

    // 3. Call Image API and persist into Cloudflare R2
    const imgRes = await callImageGenerationApi(env, userId, imagePrompt)
    imageModel = imgRes.model

    const savedR2 = await saveGeneratedImageToR2(env, imgRes.rawImage, `cocktail-${Date.now()}`, userId)
    if (!savedR2) {
      throw new Error('AI 生成图像校验或转存至媒体库失败')
    }
    const finalUrl = savedR2.url
    await kvDelete(env.CACHE, CACHE_KEYS.dashboardOverview)

    await env.DB.prepare(
      `INSERT INTO ai_generation_log
       (cocktail_id, cocktail_name, input_description, generated_prompt, image_url, text_model, image_model, generation_time_ms, status, user_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    )
      .bind(
        creation.id ?? null,
        name,
        inputDescription,
        imagePrompt,
        finalUrl,
        textModel,
        imageModel,
        Date.now() - start,
        userId
      )
      .run()

    return { imageUrl: finalUrl, prompt: imagePrompt }
  } catch (err) {
    const errMsg = redactSecrets(err instanceof Error ? err.message : String(err))
    await env.DB.prepare(
      `INSERT INTO ai_generation_log
       (cocktail_id, cocktail_name, input_description, generated_prompt, image_url, text_model, image_model, generation_time_ms, status, error_message, user_id)
       VALUES (?, ?, ?, ?, '', ?, ?, ?, 0, ?, ?)`
    )
      .bind(
        creation.id ?? null,
        name,
        inputDescription,
        imagePrompt,
        textModel,
        imageModel,
        Date.now() - start,
        errMsg.slice(0, 500),
        userId
      )
      .run()
    throw err
  }
}
