import { Hono } from 'hono'
import type { AppEnv } from '../types/env'
import { parsePagination } from '../lib/db'
import { buildPageResult, fail, ok } from '../lib/response'
import { authMiddleware, requirePermission } from '../middleware/auth'
import { getPublicAIConfigs, saveAIConfig, testAIConnection } from '../services/ai'
import { formatShanghaiDateTime } from '../lib/time'

const aiConfig = new Hono<AppEnv>()
aiConfig.use('*', authMiddleware)

// GET /api/system/ai-config
aiConfig.get('/', requirePermission('system:config:query'), async (c) => {
  const configs = await getPublicAIConfigs(c.env)
  return ok(c, configs)
})

// POST /api/system/ai-config/test
aiConfig.post('/test', requirePermission('system:config:edit'), async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    type?: 'text' | 'image'
    baseUrl?: string
    apiKey?: string
  }
  const type = body.type === 'image' ? 'image' : 'text'
  const res = await testAIConnection(c.env, {
    type,
    baseUrl: body.baseUrl ?? '',
    apiKey: body.apiKey ?? ''
  })
  return ok(c, res)
})

// POST /api/system/ai-config/save
aiConfig.post('/save', requirePermission('system:config:edit'), async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    type?: 'text' | 'image'
    baseUrl?: string
    apiKey?: string
    model?: string
  }
  if (!body.type || (body.type !== 'text' && body.type !== 'image')) {
    return fail(c, '配置类型必须为 text 或 image', 400)
  }

  await saveAIConfig(c.env, {
    type: body.type,
    baseUrl: body.baseUrl ?? '',
    apiKey: body.apiKey,
    model: body.model
  })
  return ok(c, null, 'AI 配置已加密保存')
})

// GET /api/system/ai-config/logs
aiConfig.get('/logs', requirePermission('system:config:query'), async (c) => {
  const { current, size, offset } = parsePagination(c.req.query())
  const countRow = await c.env.DB.prepare('SELECT COUNT(*) as total FROM ai_generation_log').first<{
    total: number
  }>()
  const rows = await c.env.DB.prepare(
    'SELECT * FROM ai_generation_log ORDER BY create_time DESC, id DESC LIMIT ? OFFSET ?'
  )
    .bind(size, offset)
    .all<Record<string, unknown>>()

  const records = rows.results.map((r) => ({
    id: Number(r.id),
    cocktailId: r.cocktail_id != null ? Number(r.cocktail_id) : null,
    cocktailName: String(r.cocktail_name ?? ''),
    inputDescription: String(r.input_description ?? ''),
    generatedPrompt: String(r.generated_prompt ?? ''),
    imageUrl: String(r.image_url ?? ''),
    textModel: String(r.text_model ?? ''),
    imageModel: String(r.image_model ?? ''),
    generationTimeMs: Number(r.generation_time_ms ?? 0),
    status: Number(r.status ?? 1),
    errorMessage: String(r.error_message ?? ''),
    userId: r.user_id != null ? Number(r.user_id) : undefined,
    createTime: formatShanghaiDateTime(r.create_time)
  }))

  return ok(c, buildPageResult(current, size, Number(countRow?.total ?? 0), records))
})

export default aiConfig
