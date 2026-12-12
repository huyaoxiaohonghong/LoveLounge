import { Hono } from 'hono'
import { z } from 'zod'
import type {
  CocktailBase,
  CocktailIngredient,
  FlavorType,
  MoodMatchResponse,
  MoodType,
  PortalOverview,
  PublicCocktailCreation,
  PublicLoveCard,
  PublicLoveCardSubmitResponse,
  StrengthType
} from '@lovelounge/shared'
import type { AppEnv } from '../types/env'
import {
  CACHE_KEYS,
  invalidateCocktailCache,
  invalidateLoveCardCache,
  kvGetJson,
  kvPutWithTtl,
  kvSetJson
} from '../lib/cache'
import {
  mapCocktailBase,
  mapCocktailCreation,
  mapCocktailIngredient,
  mapLoveCard,
  parsePositiveId
} from '../lib/db'
import { fail, ok } from '../lib/response'
import {
  buildHumanPassSetCookie,
  HUMAN_PASS_COOKIE_NAME,
  isTurnstileEnforced,
  readCookie,
  signHumanPass,
  verifyHumanPass,
  verifyTurnstileToken,
  type TurnstileScope
} from '../lib/turnstile'
import { runTextCompletion } from '../services/ai'

const publicRoutes = new Hono<AppEnv>()

const ALLOWED_CARD_COLORS = new Set([
  '#E86A92',
  '#FF6B9D',
  '#C084FC',
  '#E6B87D',
  '#FFB6C1',
  '#F97316',
  '#4ECDC4',
  '#A29BFE',
  '#FBBF24',
  '#10B981'
])

const publicCardSubmitSchema = z.object({
  recipientName: z.string().trim().max(40, '收件人称呼最多 40 字').optional().default(''),
  content: z
    .string()
    .trim()
    .min(4, '请至少写下 4 个字的心动寄语')
    .max(500, '信笺正文最多 500 字'),
  cardStyle: z.enum(['romantic', 'cute', 'elegant', 'simple']).optional().default('romantic'),
  backgroundColor: z
    .string()
    .trim()
    .optional()
    .default('#E86A92')
    .transform((v) => (ALLOWED_CARD_COLORS.has(v.toUpperCase()) ? v.toUpperCase() : '#E86A92')),
  isAnonymous: z.number().int().min(0).max(1).optional().default(0),
  guestName: z.string().trim().max(30, '署名最多 30 字').optional().default(''),
  website: z.string().optional().default(''), // Honeypot anti-bot field
  'cf-turnstile-response': z.string().optional().default('')
})

const turnstileVerifySchema = z.object({
  scope: z.enum(['web', 'admin']),
  'cf-turnstile-response': z.string().min(1, '请先完成人机安全验证').max(2048)
})

const moodMatchSchema = z.object({
  mood: z.enum(['romantic', 'healing', 'passionate', 'nostalgic']),
  flavor: z.enum(['citrus', 'fruity', 'sparkling', 'rich']),
  strength: z.enum(['light', 'balanced', 'strong'])
})

function getClientIp(c: { req: { header: (name: string) => string | undefined } }): string {
  const raw = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'anonymous'
  return raw.split(',')[0].trim().slice(0, 64)
}

async function loadPublicBases(env: AppEnv['Bindings']): Promise<CocktailBase[]> {
  const cached = await kvGetJson<CocktailBase[]>(env.CACHE, CACHE_KEYS.cocktailBases)
  if (cached) return cached

  const res = await env.DB.prepare(
    'SELECT * FROM cocktail_base WHERE status = 1 ORDER BY sort ASC, id ASC'
  ).all<Record<string, unknown>>()
  const list = res.results.map(mapCocktailBase)
  await kvSetJson(env.CACHE, CACHE_KEYS.cocktailBases, list, 3600)
  return list
}

async function loadPublicIngredients(env: AppEnv['Bindings']): Promise<CocktailIngredient[]> {
  const cached = await kvGetJson<CocktailIngredient[]>(env.CACHE, CACHE_KEYS.cocktailIngredients)
  if (cached) return cached

  const res = await env.DB.prepare(
    'SELECT * FROM cocktail_ingredient WHERE status = 1 ORDER BY sort ASC, id ASC'
  ).all<Record<string, unknown>>()
  const list = res.results.map(mapCocktailIngredient)
  await kvSetJson(env.CACHE, CACHE_KEYS.cocktailIngredients, list, 3600)
  return list
}

async function loadPortalConfigFlags(db: D1Database) {
  const rows = await db
    .prepare(
      `SELECT config_key, config_value
       FROM sys_config
       WHERE config_key IN ('site_name', 'site_description', 'allow_public_card_submit', 'public_card_auto_approve')`
    )
    .all<{ config_key: string; config_value: string }>()
  return new Map(rows.results.map((r) => [r.config_key, r.config_value]))
}

async function loadOrBuildPortalOverview(env: AppEnv['Bindings']): Promise<PortalOverview> {
  const cached = await kvGetJson<PortalOverview>(env.CACHE, CACHE_KEYS.portalData)
  if (cached) return cached

  const [siteMap, cardRows, cocktailRows, cardAgg, cocktailAgg, bases, ingredients] =
    await Promise.all([
      loadPortalConfigFlags(env.DB),
      env.DB.prepare(
        `SELECT lc.*, u.nickname as sender_nickname
         FROM love_card lc
         LEFT JOIN sys_user u ON u.id = lc.user_id
         WHERE lc.status = 1
         ORDER BY lc.like_count DESC, lc.create_time DESC
         LIMIT 60`
      ).all<Record<string, unknown>>(),
      env.DB.prepare(
        `SELECT cc.*, u.nickname as creator_nickname
         FROM cocktail_creation cc
         LEFT JOIN sys_user u ON u.id = cc.user_id
         WHERE cc.status = 1
         ORDER BY cc.like_count DESC, cc.create_time DESC
         LIMIT 60`
      ).all<Record<string, unknown>>(),
      env.DB.prepare(
        `SELECT COUNT(*) as total, COALESCE(SUM(like_count), 0) as likes, COALESCE(SUM(view_count), 0) as views
         FROM love_card WHERE status = 1`
      ).first<{ total: number; likes: number; views: number }>(),
      env.DB.prepare(
        `SELECT COUNT(*) as total, COALESCE(SUM(like_count), 0) as likes, COALESCE(SUM(view_count), 0) as views
         FROM cocktail_creation WHERE status = 1`
      ).first<{ total: number; likes: number; views: number }>(),
      loadPublicBases(env),
      loadPublicIngredients(env)
    ])

  const baseMap = new Map(bases.map((b) => [b.id, b]))
  const ingMap = new Map(ingredients.map((i) => [i.id, i.name]))

  // Strictly redact author identity when a card is marked anonymous
  const loveCards: PublicLoveCard[] = cardRows.results.map((row) => {
    const card = mapLoveCard(row)
    return {
      id: card.id,
      recipientName: card.recipientName,
      content: card.content,
      cardStyle: card.cardStyle,
      backgroundColor: card.backgroundColor,
      fontStyle: card.fontStyle,
      isAnonymous: card.isAnonymous,
      likeCount: card.likeCount,
      viewCount: card.viewCount,
      senderName: card.isAnonymous === 1 ? '匿名旅人' : card.senderNickname || '浪漫旅人',
      pairedCocktail: null,
      createTime: card.createTime
    }
  })

  const cardById = new Map(loveCards.map((card) => [card.id, card]))

  const cocktails: PublicCocktailCreation[] = cocktailRows.results.map((row) => {
    const item = mapCocktailCreation(row)
    const base = baseMap.get(item.baseId)
    const linkedCard = item.loveCardId ? cardById.get(item.loveCardId) : undefined
    const pairedCard = linkedCard
      ? {
          id: linkedCard.id,
          recipientName: linkedCard.recipientName,
          excerpt: linkedCard.content.length > 56 ? `${linkedCard.content.slice(0, 56)}…` : linkedCard.content,
          senderName: linkedCard.senderName,
          cardStyle: linkedCard.cardStyle,
          backgroundColor: linkedCard.backgroundColor
        }
      : null

    const publicDrink: PublicCocktailCreation = {
      id: item.id,
      name: item.name,
      description: item.description,
      baseId: item.baseId,
      baseName: base?.name || '精选基酒',
      baseNameEn: base?.nameEn || 'Signature',
      baseColor: base?.color || '#C084FC',
      alcoholContent: base?.alcoholContent ?? 40,
      ingredients: item.ingredients.map((ing) => ({
        ...ing,
        name: ingMap.get(ing.id) || ing.name || '特调配料'
      })),
      imageUrl: item.imageUrl,
      loveCardId: item.loveCardId ?? null,
      pairedCard,
      likeCount: item.likeCount,
      viewCount: item.viewCount,
      creatorName: item.creatorNickname || '酒馆调酒师',
      createTime: item.createTime
    }

    // Back-link highest-ranked cocktail onto its companion love card
    if (linkedCard && !linkedCard.pairedCocktail) {
      linkedCard.pairedCocktail = {
        id: publicDrink.id,
        name: publicDrink.name,
        baseName: publicDrink.baseName,
        baseColor: publicDrink.baseColor
      }
    }

    return publicDrink
  })

  const overview: PortalOverview = {
    site: {
      name: siteMap.get('site_name') || 'LoveLounge',
      description: siteMap.get('site_description') || '恋与酒歌 - 浪漫星空下的文字与特调空间',
      allowPublicCardSubmit: siteMap.get('allow_public_card_submit') !== '0',
      publicCardAutoApprove: siteMap.get('public_card_auto_approve') !== '0'
    },
    stats: {
      loveCardCount: Number(cardAgg?.total ?? loveCards.length),
      cocktailCount: Number(cocktailAgg?.total ?? cocktails.length),
      totalLikes: Number(cardAgg?.likes ?? 0) + Number(cocktailAgg?.likes ?? 0),
      totalViews: Number(cardAgg?.views ?? 0) + Number(cocktailAgg?.views ?? 0),
      baseCount: bases.length
    },
    loveCards,
    cocktails,
    bases,
    ingredients
  }

  await kvSetJson(env.CACHE, CACHE_KEYS.portalData, overview, 120)
  return overview
}

// ---------- Curated Sommelier Scoring Engine ----------

const MOOD_LABELS: Record<MoodType, string> = {
  romantic: '心动微甜',
  healing: '深夜治愈',
  passionate: '热烈微醺',
  nostalgic: '慵懒怀旧'
}

const FLAVOR_LABELS: Record<FlavorType, string> = {
  citrus: '清爽柑橘',
  fruity: '花果微甜',
  sparkling: '气泡轻盈',
  rich: '醇厚微烈'
}

const STRENGTH_LABELS: Record<StrengthType, string> = {
  light: '轻柔微醺',
  balanced: '恰到好处',
  strong: '浓郁烈性'
}

function scoreCocktailForMood(
  drink: PublicCocktailCreation,
  mood: MoodType,
  flavor: FlavorType,
  strength: StrengthType
): number {
  let score = 62
  const baseLower = drink.baseNameEn.toLowerCase()
  const ingText = `${drink.name} ${drink.description} ${drink.ingredients.map((i) => i.name || '').join(' ')}`

  // Flavor signals
  if (flavor === 'citrus' && /(青柠|柠檬|橙|柑)/.test(ingText)) score += 18
  if (flavor === 'fruity' && /(蔓越莓|菠萝|石榴|樱桃|蜜桃|初恋|甜)/.test(ingText)) score += 18
  if (flavor === 'sparkling' && /(苏打|汤力|姜汁|气泡|莫吉托|星泡)/.test(ingText)) score += 18
  if (flavor === 'rich' && (baseLower.includes('whiskey') || baseLower.includes('brandy') || /(陈酿|琥珀|丝绒|橙皮)/.test(ingText))) {
    score += 20
  }

  // Strength signals
  const sodaCount = drink.ingredients.filter((i) => /(苏打|汤力|姜汁|汁)/.test(i.name || '')).length
  if (strength === 'light') {
    if (sodaCount >= 2 || drink.alcoholContent <= 38) score += 12
    if (baseLower.includes('vodka') || baseLower.includes('rum')) score += 4
  } else if (strength === 'balanced') {
    if (drink.alcoholContent === 40) score += 10
    if (baseLower.includes('gin') || baseLower.includes('rum')) score += 6
  } else if (strength === 'strong') {
    if (drink.alcoholContent >= 42 || baseLower.includes('whiskey') || baseLower.includes('brandy') || baseLower.includes('tequila')) {
      score += 15
    }
  }

  // Mood resonance
  if (mood === 'romantic' && (baseLower.includes('gin') || baseLower.includes('vodka') || /(初恋|星|蜜桃|月光)/.test(ingText))) {
    score += 10
  } else if (mood === 'healing' && (baseLower.includes('brandy') || baseLower.includes('gin') || /(晚安|温柔|月光|治愈)/.test(ingText))) {
    score += 10
  } else if (mood === 'passionate' && (baseLower.includes('tequila') || baseLower.includes('rum') || /(落日|海岛|盛夏|炽热)/.test(ingText))) {
    score += 10
  } else if (mood === 'nostalgic' && (baseLower.includes('whiskey') || baseLower.includes('brandy') || /(旧梦|琥珀|深夜|时光)/.test(ingText))) {
    score += 10
  }

  return Math.min(99, Math.max(76, score))
}

function buildCuratedBartenderNote(
  mood: MoodType,
  flavor: FlavorType,
  drink: PublicCocktailCreation
): string {
  const moodMap: Record<MoodType, string> = {
    romantic: `今晚的心跳偏甜，以${drink.baseName}为底的「${drink.name}」刚好接住这份悸动——轻晃冰块，让余韵替你把未说出口的喜欢慢慢讲完。`,
    healing: `把白天的喧嚣留在门外吧。这杯「${drink.name}」带着${FLAVOR_LABELS[flavor]}的柔和层次，伴着丝绒夜色小口慢品，刚好熨帖此刻的疲惫。`,
    passionate: `今夜适合一点明亮的微醺火花！「${drink.name}」以${drink.baseName}点燃果香与气泡，每一口都像星河落进杯口的璀璨瞬间。`,
    nostalgic: `有些回忆适合在琥珀灯光下重温。这杯「${drink.name}」把${drink.baseName}的温润收进细碎夜风里，敬旧时光，也敬此刻仍会心动的你。`
  }
  return moodMap[mood]
}

// GET /api/public/portal (No auth required — KV cached overview for public website)
publicRoutes.get('/portal', async (c) => {
  const overview = await loadOrBuildPortalOverview(c.env)
  c.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
  return ok(c, overview)
})

// POST /api/public/mood-match (Zero-login interactive bartender pairing, optionally AI-enhanced)
publicRoutes.post('/mood-match', async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = moodMatchSchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, '请选择完整的心情、风味与酒精度偏好', 400)
  }

  const { mood, flavor, strength } = parsed.data
  const overview = await loadOrBuildPortalOverview(c.env)

  if (overview.cocktails.length === 0) {
    return ok<MoodMatchResponse>(c, {
      cocktail: null,
      loveCard: overview.loveCards[0] ?? null,
      matchScore: 90,
      bartenderNote: '酒单正在酝酿新作，先展读一封星河信笺吧。',
      aiPowered: false
    })
  }

  const ranked = overview.cocktails
    .map((drink) => ({
      drink,
      score: scoreCocktailForMood(drink, mood, flavor, strength)
    }))
    .sort((a, b) => b.score - a.score || b.drink.likeCount - a.drink.likeCount)

  const best = ranked[0]
  const preferredStyleMap: Record<MoodType, string[]> = {
    romantic: ['romantic', 'cute'],
    healing: ['simple', 'elegant'],
    passionate: ['romantic', 'cute'],
    nostalgic: ['elegant', 'simple']
  }

  let matchedCard: PublicLoveCard | null = null
  if (best.drink.loveCardId) {
    matchedCard = overview.loveCards.find((card) => card.id === best.drink.loveCardId) ?? null
  }
  if (!matchedCard && overview.loveCards.length > 0) {
    const styles = preferredStyleMap[mood]
    matchedCard =
      overview.loveCards.find((card) => styles.includes(card.cardStyle)) ?? overview.loveCards[0]
  }

  let bartenderNote = buildCuratedBartenderNote(mood, flavor, best.drink)
  let aiPowered = false

  // Best-effort AI bartender whisper when admin has configured an AI text key (rate-limited per IP & human-pass gated)
  const ip = getClientIp(c)
  const aiLimitKey = CACHE_KEYS.publicMoodAiLimit(ip)
  let canUseAi = !(await c.env.CACHE.get(aiLimitKey))
  if (canUseAi && isTurnstileEnforced(c.env)) {
    const reqHost = (c.req.header('X-Forwarded-Host') || new URL(c.req.url).hostname)
      .split(',')[0]
      .trim()
      .toLowerCase()
      .split(':')[0]
    const cookieVal = readCookie(c.req.header('Cookie'), HUMAN_PASS_COOKIE_NAME)
    const verifiedPass = cookieVal
      ? await verifyHumanPass(cookieVal, 'web', c.env, reqHost)
      : null
    canUseAi = Boolean(verifiedPass)
  }

  if (canUseAi) {
    const aiCfg = await c.env.DB.prepare(
      "SELECT base_url, api_key FROM ai_config WHERE config_type = 'text' AND enabled = 1 LIMIT 1"
    ).first<{ base_url: string; api_key: string }>()
    if (aiCfg?.base_url && aiCfg?.api_key) {
      try {
        // Reserve rate-limit window before external LLM call to prevent concurrent bursts
        await kvPutWithTtl(c.env.CACHE, aiLimitKey, '1', 60)
        const prompt = `访客心情：${MOOD_LABELS[mood]}；偏爱风味：${FLAVOR_LABELS[flavor]}；酒精度倾向：${STRENGTH_LABELS[strength]}。推荐特调：「${best.drink.name}」（基酒：${best.drink.baseName}，风味：${best.drink.description}）。`
        const aiRes = await runTextCompletion(
          c.env,
          1,
          '你是深夜星空酒馆 LoveLounge 的首席调酒师。请根据访客此刻的心情与风味，为推荐的鸡尾酒写一句温柔、电影感、40-75字的中文微醺评语，直接输出正文，不要引号。',
          prompt
        )
        if (aiRes.text) {
          bartenderNote = aiRes.text.slice(0, 140)
          aiPowered = true
        }
      } catch {
        // Silently keep curated sommelier note so public users never see AI errors
      }
    }
  }

  return ok<MoodMatchResponse>(c, {
    cocktail: best.drink,
    loveCard: matchedCard,
    matchScore: best.score,
    bartenderNote,
    aiPowered
  })
})

// POST /api/public/love-cards (Zero-login guest love letter submission with rate limit & moderation flag)
publicRoutes.post('/love-cards', async (c) => {
  const siteMap = await loadPortalConfigFlags(c.env.DB)
  if (siteMap.get('allow_public_card_submit') === '0') {
    return fail(c, '当前暂未开放游客公开投递，请稍后再来', 403, 403)
  }

  const body = await c.req.json().catch(() => null)
  const parsed = publicCardSubmitSchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, parsed.error.errors[0]?.message || '请检查信笺内容格式', 400)
  }

  const d = parsed.data
  // Silent honeypot check for automated spambots
  if (d.website.trim().length > 0) {
    return fail(c, '请求校验失败', 400)
  }

  // Canonical Cloudflare Turnstile verification for public letter submissions
  const ip = getClientIp(c)
  const turnstileCheck = await verifyTurnstileToken(
    c.env,
    d['cf-turnstile-response'],
    'submit_letter',
    ip
  )
  if (!turnstileCheck.ok) {
    return fail(c, '人机安全验证未通过或已过期，请重新验证后再投递', 403, 403)
  }

  // KV IP rate-limit: max 3 submissions per 10 minutes
  const limitKey = CACHE_KEYS.publicCardSubmitLimit(ip)
  const rateState = (await kvGetJson<{ count: number }>(c.env.CACHE, limitKey)) ?? { count: 0 }
  if (rateState.count >= 3) {
    return fail(c, '投递太频繁啦，稍作休息 10 分钟后再寄出新信笺吧', 429, 429)
  }

  const autoApprove = siteMap.get('public_card_auto_approve') !== '0'
  const status = autoApprove ? 1 : 2 // 1 = published, 2 = pending review
  const effectiveAnonymous = d.isAnonymous === 1 || !d.guestName ? 1 : 0
  const effectiveGuestName = effectiveAnonymous === 1 ? '' : d.guestName

  const insertRes = await c.env.DB.prepare(
    `INSERT INTO love_card
     (user_id, recipient_name, content, card_style, background_color, font_style, is_anonymous, guest_name, source, status)
     VALUES (0, ?, ?, ?, ?, 'default', ?, ?, 'public', ?)`
  )
    .bind(
      d.recipientName,
      d.content,
      d.cardStyle,
      d.backgroundColor,
      effectiveAnonymous,
      effectiveGuestName,
      status
    )
    .run()

  const newId = Number(insertRes.meta.last_row_id)
  await Promise.all([
    kvSetJson(c.env.CACHE, limitKey, { count: rateState.count + 1 }, 600),
    invalidateLoveCardCache(c.env.CACHE)
  ])

  const createdCard: PublicLoveCard = {
    id: newId,
    recipientName: d.recipientName,
    content: d.content,
    cardStyle: d.cardStyle,
    backgroundColor: d.backgroundColor,
    fontStyle: 'default',
    isAnonymous: effectiveAnonymous,
    likeCount: 0,
    viewCount: 0,
    senderName: effectiveAnonymous === 1 ? '匿名旅人' : effectiveGuestName,
    pairedCocktail: null,
    createTime: new Date().toISOString().replace('T', ' ').slice(0, 19)
  }

  const payload: PublicLoveCardSubmitResponse = {
    id: newId,
    status,
    published: autoApprove,
    ...(autoApprove ? { card: createdCard } : {})
  }

  return ok(
    c,
    payload,
    autoApprove ? '信笺已点亮并飞入爱情星河' : '信笺已投递成功，等待策展人审核后点亮星河'
  )
})

// POST /api/public/love-cards/:id/like (Rate-limited per IP in KV)
publicRoutes.post('/love-cards/:id/like', async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) {
    return fail(c, '无效的卡片 ID', 400)
  }

  const existing = await c.env.DB.prepare(
    'SELECT id, like_count FROM love_card WHERE id = ? AND status = 1'
  )
    .bind(id)
    .first<{ id: number; like_count: number }>()
  if (!existing) {
    return fail(c, '卡片不存在或未公开', 404, 404)
  }

  const ip = getClientIp(c)
  const limitKey = CACHE_KEYS.publicLikeLimit('card', id, ip)
  const recent = await c.env.CACHE.get(limitKey)
  if (recent) {
    return fail(c, '刚刚已经点过赞啦，稍后再来表达心动吧', 429, 429)
  }

  await c.env.DB.prepare(
    'UPDATE love_card SET like_count = like_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()

  await Promise.all([
    c.env.CACHE.put(limitKey, '1', { expirationTtl: 60 }),
    invalidateLoveCardCache(c.env.CACHE)
  ])

  return ok(c, { likeCount: Number(existing.like_count) + 1 }, '点赞成功')
})

// POST /api/public/love-cards/:id/view (Soft per-IP 30s dedupe)
publicRoutes.post('/love-cards/:id/view', async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) {
    return fail(c, '无效的卡片 ID', 400)
  }

  const ip = getClientIp(c)
  const dedupeKey = CACHE_KEYS.publicViewLimit('card', id, ip)
  if (await c.env.CACHE.get(dedupeKey)) {
    return ok(c, { counted: false })
  }

  const res = await c.env.DB.prepare(
    'UPDATE love_card SET view_count = view_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()
  if ((res.meta.changes ?? 0) === 0) {
    return fail(c, '卡片不存在或未公开', 404, 404)
  }

  await kvPutWithTtl(c.env.CACHE, dedupeKey, '1', 60)
  return ok(c, { counted: true })
})

// POST /api/public/cocktails/:id/like (Rate-limited per IP in KV)
publicRoutes.post('/cocktails/:id/like', async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) {
    return fail(c, '无效的鸡尾酒 ID', 400)
  }

  const existing = await c.env.DB.prepare(
    'SELECT id, like_count FROM cocktail_creation WHERE id = ? AND status = 1'
  )
    .bind(id)
    .first<{ id: number; like_count: number }>()
  if (!existing) {
    return fail(c, '鸡尾酒不存在或未公开', 404, 404)
  }

  const ip = getClientIp(c)
  const limitKey = CACHE_KEYS.publicLikeLimit('cocktail', id, ip)
  const recent = await c.env.CACHE.get(limitKey)
  if (recent) {
    return fail(c, '刚刚已经点过赞啦，稍后再来微醺吧', 429, 429)
  }

  await c.env.DB.prepare(
    'UPDATE cocktail_creation SET like_count = like_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()

  await Promise.all([
    c.env.CACHE.put(limitKey, '1', { expirationTtl: 60 }),
    invalidateCocktailCache(c.env.CACHE)
  ])

  return ok(c, { likeCount: Number(existing.like_count) + 1 }, '点赞成功')
})

// POST /api/public/cocktails/:id/view (Soft per-IP 30s dedupe)
publicRoutes.post('/cocktails/:id/view', async (c) => {
  const id = parsePositiveId(c.req.param('id'))
  if (!id) {
    return fail(c, '无效的鸡尾酒 ID', 400)
  }

  const ip = getClientIp(c)
  const dedupeKey = CACHE_KEYS.publicViewLimit('cocktail', id, ip)
  if (await c.env.CACHE.get(dedupeKey)) {
    return ok(c, { counted: false })
  }

  const res = await c.env.DB.prepare(
    'UPDATE cocktail_creation SET view_count = view_count + 1 WHERE id = ? AND status = 1'
  )
    .bind(id)
    .run()
  if ((res.meta.changes ?? 0) === 0) {
    return fail(c, '鸡尾酒不存在或未公开', 404, 404)
  }

  await kvPutWithTtl(c.env.CACHE, dedupeKey, '1', 60)
  return ok(c, { counted: true })
})

// GET /api/public/turnstile/status?scope=web|admin
publicRoutes.get('/turnstile/status', async (c) => {
  const scopeRaw = c.req.query('scope')
  const scope: TurnstileScope = scopeRaw === 'admin' ? 'admin' : 'web'
  const enabled = isTurnstileEnforced(c.env)
  const sitekey = c.env.TURNSTILE_SITEKEY?.trim() || ''

  c.header('Cache-Control', 'no-store')

  if (!enabled) {
    return ok(c, {
      enabled: false,
      verified: true,
      sitekey,
      expiresAt: null
    })
  }

  const reqHost = (c.req.header('X-Forwarded-Host') || new URL(c.req.url).hostname)
    .split(',')[0]
    .trim()
    .toLowerCase()
    .split(':')[0]
  const cookieValue = readCookie(c.req.header('Cookie'), HUMAN_PASS_COOKIE_NAME)
  const verifiedPayload = cookieValue
    ? await verifyHumanPass(cookieValue, scope, c.env, reqHost)
    : null

  return ok(c, {
    enabled: true,
    verified: Boolean(verifiedPayload),
    sitekey,
    expiresAt: verifiedPayload ? new Date(verifiedPayload.exp * 1000).toISOString() : null
  })
})

// POST /api/public/turnstile/verify (Site-entry human verification gate -> issues signed HttpOnly cookie)
publicRoutes.post('/turnstile/verify', async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = turnstileVerifySchema.safeParse(body)
  if (!parsed.success) {
    return fail(c, parsed.error.errors[0]?.message || '请先完成人机安全验证', 400)
  }

  const { scope } = parsed.data
  const expectedAction = scope === 'admin' ? 'admin_entry' : 'web_entry'
  const ip = getClientIp(c)

  const check = await verifyTurnstileToken(
    c.env,
    parsed.data['cf-turnstile-response'],
    expectedAction,
    ip
  )
  if (!check.ok) {
    return fail(c, '人机安全验证未通过，请重试', 403, 403)
  }

  const host = check.hostname || new URL(c.req.url).hostname
  const { cookieValue, expiresAt } = await signHumanPass(scope, host, c.env)
  c.header('Set-Cookie', buildHumanPassSetCookie(c, cookieValue))
  c.header('Cache-Control', 'no-store')

  return ok(c, { verified: true, expiresAt }, '人机安全验证已通过')
})

export default publicRoutes
