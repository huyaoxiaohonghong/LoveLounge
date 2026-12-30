import { Hono, type Context } from 'hono'
import type { FileStats, FileUploadResult, SysConfig } from '@lovelounge/shared'
import type { AppEnv } from '../types/env'
import { formatFileSize, redactSecrets } from '../lib/crypto'
import { escapeLike, mapCmsFile, parsePagination, parsePositiveId } from '../lib/db'
import { buildPageResult, fail, ok } from '../lib/response'
import { CACHE_KEYS, checkAndBumpUserAiLimit, kvDelete, kvGetJson } from '../lib/cache'
import { authMiddleware, isAdmin, requirePermission } from '../middleware/auth'
import {
  deleteFromR2,
  saveGeneratedImageToR2,
  uploadFileToR2AndSave,
  validateUploadPayload
} from '../services/r2'
import { callImageGenerationApi } from '../services/ai'

const files = new Hono<AppEnv>()
files.use('*', authMiddleware)

const DEFAULT_MAX_FILE_MB = 50

async function getMaxFileSizeConfig(env: AppEnv['Bindings']): Promise<{ maxMb: number; maxBytes: number }> {
  let maxMb = DEFAULT_MAX_FILE_MB
  const cachedConfigs = await kvGetJson<SysConfig[]>(env.CACHE, CACHE_KEYS.sysConfigs)
  const cachedItem = cachedConfigs?.find((c) => c.configKey === 'upload_max_size')
  if (cachedItem) {
    const parsed = Number(cachedItem.configValue)
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) maxMb = parsed
  } else {
    const row = await env.DB.prepare("SELECT config_value FROM sys_config WHERE config_key = 'upload_max_size' LIMIT 1")
      .first<{ config_value: string }>()
    const parsed = Number(row?.config_value)
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) maxMb = parsed
  }
  return { maxMb, maxBytes: maxMb * 1024 * 1024 }
}

interface UploadedFileLike {
  name?: string
  type?: string
  size: number
  arrayBuffer: () => Promise<ArrayBuffer>
}

function isUploadedFile(value: unknown): value is UploadedFileLike {
  return Boolean(value && typeof value === 'object' && 'arrayBuffer' in value && typeof (value as UploadedFileLike).arrayBuffer === 'function')
}

// GET /api/files/stats
files.get('/stats', requirePermission('content:file:list'), async (c) => {
  const user = c.get('user')!
  const ownerWhere = isAdmin(user) ? '' : 'AND user_id = ?'
  const ownerParams = isAdmin(user) ? [] : [user.userId]
  const row = await c.env.DB.prepare(
    `SELECT
       COUNT(*) as total_files,
       COALESCE(SUM(size), 0) as total_size,
       SUM(CASE WHEN storage_type = 'r2' THEN 1 ELSE 0 END) as r2_files,
       SUM(CASE WHEN type LIKE 'image/%' THEN 1 ELSE 0 END) as image_files,
       SUM(CASE WHEN type LIKE 'video/%' THEN 1 ELSE 0 END) as video_files
     FROM cms_file
     WHERE deleted = 0 ${ownerWhere}`
  )
    .bind(...ownerParams)
    .first<{
    total_files: number
    total_size: number
    r2_files: number
    image_files: number
    video_files: number
  }>()

  const totalFiles = Number(row?.total_files ?? 0)
  const totalSize = Number(row?.total_size ?? 0)
  const imageFiles = Number(row?.image_files ?? 0)
  const videoFiles = Number(row?.video_files ?? 0)

  const stats: FileStats = {
    totalFiles,
    totalSize,
    totalSizeFormatted: formatFileSize(totalSize),
    r2Files: Number(row?.r2_files ?? totalFiles),
    imageFiles,
    videoFiles,
    otherFiles: Math.max(0, totalFiles - imageFiles - videoFiles)
  }

  return ok(c, stats)
})

// GET /api/files
files.get('/', requirePermission('content:file:list'), async (c) => {
  const user = c.get('user')!
  const query = c.req.query()
  const { current, size, offset } = parsePagination(query)

  const where: string[] = ['deleted = 0']
  const params: unknown[] = []

  if (!isAdmin(user)) {
    where.push('user_id = ?')
    params.push(user.userId)
  }

  if (query.type) {
    where.push("type LIKE ? ESCAPE '\\'")
    params.push(`${escapeLike(query.type)}%`)
  }
  if (query.storageType) {
    where.push('storage_type = ?')
    params.push(query.storageType)
  }
  if (query.keyword) {
    const pat = `%${escapeLike(query.keyword)}%`
    where.push("(original_name LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\')")
    params.push(pat, pat)
  }

  const whereSql = `WHERE ${where.join(' AND ')}`
  const countRow = await c.env.DB.prepare(`SELECT COUNT(*) as total FROM cms_file ${whereSql}`)
    .bind(...params)
    .first<{ total: number }>()

  const listRes = await c.env.DB.prepare(
    `SELECT * FROM cms_file ${whereSql} ORDER BY create_time DESC, id DESC LIMIT ? OFFSET ?`
  )
    .bind(...params, size, offset)
    .all<Record<string, unknown>>()

  return ok(c, buildPageResult(current, size, Number(countRow?.total ?? 0), listRes.results.map(mapCmsFile)))
})

// GET /api/files/:id
files.get('/:id', requirePermission('content:file:list'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的文件 ID', 400)
  const row = await c.env.DB.prepare('SELECT * FROM cms_file WHERE id = ? AND deleted = 0')
    .bind(id)
    .first<Record<string, unknown>>()
  if (!row) return fail(c, '文件不存在', 404)
  if (!isAdmin(user) && Number(row.user_id) !== user.userId) {
    return fail(c, '无权访问该文件', 403, 403)
  }
  return ok(c, mapCmsFile(row))
})

// POST /api/files/upload
files.post('/upload', requirePermission('content:file:add'), async (c) => {
  const user = c.get('user')!
  const formData = await c.req.formData()
  const raw = formData.get('file') as unknown
  if (!isUploadedFile(raw)) {
    return fail(c, '请选择要上传的文件', 400)
  }
  const { maxMb, maxBytes } = await getMaxFileSizeConfig(c.env)
  if (raw.size > maxBytes) {
    return fail(c, `文件大小不能超过 ${maxMb}MB`, 400)
  }

  const bytes = new Uint8Array(await raw.arrayBuffer())
  if (bytes.byteLength > maxBytes) {
    return fail(c, `文件大小不能超过 ${maxMb}MB`, 400)
  }
  const checked = validateUploadPayload(bytes, raw.type || '')
  if (!checked.ok) {
    return fail(c, checked.message, 400)
  }

  const result = await uploadFileToR2AndSave(c.env, {
    data: bytes,
    originalName: raw.name || `unnamed.${checked.ext}`,
    contentType: checked.mime,
    folder: checked.mime.startsWith('image/') ? 'images' : 'files',
    userId: user.userId
  })

  await kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview)
  return ok(c, result, '文件上传成功')
})

// POST /api/files/upload/batch
files.post('/upload/batch', requirePermission('content:file:add'), async (c) => {
  const user = c.get('user')!
  const formData = await c.req.formData()
  const entries = formData.getAll('files') as unknown[]
  const validFiles = entries.filter(isUploadedFile)

  if (validFiles.length === 0) {
    return fail(c, '请选择要上传的文件', 400)
  }
  if (validFiles.length > 10) {
    return fail(c, '单次批量上传最多支持 10 个文件', 400)
  }

  const { maxMb, maxBytes } = await getMaxFileSizeConfig(c.env)
  const maxBatchBytes = Math.min(maxBytes * 2, 48 * 1024 * 1024)
  let declaredTotal = 0
  for (const file of validFiles) {
    if (file.size > maxBytes) {
      return fail(c, `文件 ${file.name || 'unnamed'} 超过 ${maxMb}MB 限制`, 400)
    }
    declaredTotal += Math.max(0, Number(file.size || 0))
  }
  if (declaredTotal > maxBatchBytes) {
    return fail(c, `单次批量上传总大小不能超过 ${Math.floor(maxBatchBytes / (1024 * 1024))}MB`, 400)
  }

  // Validate and persist sequentially to avoid holding all uncompressed file buffers in Worker RAM
  const results: FileUploadResult[] = []
  let actualTotal = 0
  try {
    for (const file of validFiles) {
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (bytes.byteLength > maxBytes) {
        throw new Error(`文件 ${file.name || 'unnamed'} 超过 ${maxMb}MB 限制`)
      }
      actualTotal += bytes.byteLength
      if (actualTotal > maxBatchBytes) {
        throw new Error(`单次批量上传总大小不能超过 ${Math.floor(maxBatchBytes / (1024 * 1024))}MB`)
      }

      const checked = validateUploadPayload(bytes, file.type || '')
      if (!checked.ok) {
        throw new Error(`${file.name || 'unnamed'}: ${checked.message}`)
      }

      const uploaded = await uploadFileToR2AndSave(c.env, {
        data: bytes,
        originalName: file.name || `unnamed.${checked.ext}`,
        contentType: checked.mime,
        folder: checked.mime.startsWith('image/') ? 'images' : 'files',
        userId: user.userId
      })
      results.push(uploaded)
    }
  } catch (err) {
    // Best-effort rollback of previously uploaded items from the same failed batch
    if (results.length > 0) {
      await Promise.allSettled(
        results.map(async (item) => {
          const row = await c.env.DB.prepare('SELECT path FROM cms_file WHERE id = ?')
            .bind(item.id)
            .first<{ path: string }>()
          if (row?.path) {
            await deleteFromR2(c.env, row.path).catch(() => {})
          }
          await c.env.DB.prepare('UPDATE cms_file SET deleted = 1 WHERE id = ?').bind(item.id).run()
        })
      )
    }
    return fail(c, err instanceof Error ? err.message : '批量上传失败', 400)
  }

  await kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview)
  return ok(c, results, `成功上传 ${results.length} 个文件`)
})

// POST /api/files/generate-image
files.post('/generate-image', requirePermission('content:file:add'), async (c) => {
  const user = c.get('user')!
  const body = (await c.req.json().catch(() => ({}))) as { prompt?: string }
  const prompt = body.prompt?.trim()
  if (!prompt) return fail(c, '请输入图片描述', 400)
  if (prompt.length > 1500) return fail(c, '图片描述不能超过 1500 字', 400)
  if (!(await checkAndBumpUserAiLimit(c.env.CACHE, user.userId))) {
    return fail(c, 'AI 生成请求过于频繁，请稍后再试', 429, 429)
  }

  try {
    const imgRes = await callImageGenerationApi(c.env, user.userId, prompt)
    const saved = await saveGeneratedImageToR2(c.env, imgRes.rawImage, `ai-${Date.now()}`, user.userId)
    if (!saved) {
      return fail(c, 'AI 已生成图片，但保存至媒体库失败', 500)
    }
    await kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview)
    return ok(c, { ...saved, imageUrl: saved.url, prompt }, 'AI 图片生成成功并已保存至媒体库')
  } catch (err) {
    return fail(c, err instanceof Error ? redactSecrets(err.message) : 'AI 图片生成失败', 500)
  }
})

// POST /api/files/batch-delete & DELETE /api/files/batch
async function handleBatchDelete(c: Context<AppEnv>) {
  const user = c.get('user')!
  const body = (await c.req.json().catch(() => null)) as number[] | { ids?: number[] } | null
  const ids = Array.isArray(body) ? body.map(Number) : Array.isArray(body?.ids) ? body.ids.map(Number) : []
  const validIds = Array.from(new Set(ids.filter((id) => Number.isInteger(id) && id > 0)))
  if (validIds.length === 0) return fail(c, '请选择要删除的文件', 400)
  if (validIds.length > 50) return fail(c, '单次最多批量删除 50 个文件', 400)

  const placeholders = validIds.map(() => '?').join(',')
  const rows = await c.env.DB.prepare(
    `SELECT id, path, user_id FROM cms_file WHERE id IN (${placeholders}) AND deleted = 0`
  )
    .bind(...validIds)
    .all<{ id: number; path: string; user_id: number | null }>()

  if (rows.results.length === 0) return fail(c, '未找到可删除的文件', 404)
  if (!isAdmin(user) && rows.results.some((r) => Number(r.user_id) !== user.userId)) {
    return fail(c, '无权删除他人文件', 403, 403)
  }

  await c.env.DB.prepare(
    `UPDATE cms_file SET deleted = 1, update_time = datetime('now') WHERE id IN (${placeholders})`
  )
    .bind(...validIds)
    .run()
  await Promise.all(rows.results.map((r) => deleteFromR2(c.env, r.path)))

  await kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview)
  return ok(c, null, '批量删除成功')
}

files.post('/batch-delete', requirePermission('content:file:delete'), handleBatchDelete)
files.delete('/batch', requirePermission('content:file:delete'), handleBatchDelete)

// DELETE /api/files/:id
files.delete('/:id', requirePermission('content:file:delete'), async (c) => {
  const user = c.get('user')!
  const id = parsePositiveId(c.req.param('id'))
  if (!id) return fail(c, '无效的文件 ID', 400)
  const row = await c.env.DB.prepare('SELECT id, path, user_id FROM cms_file WHERE id = ? AND deleted = 0')
    .bind(id)
    .first<{ id: number; path: string; user_id: number | null }>()
  if (!row) return fail(c, '文件不存在', 404)
  if (!isAdmin(user) && Number(row.user_id) !== user.userId) {
    return fail(c, '无权删除此文件', 403, 403)
  }

  await c.env.DB.prepare(`UPDATE cms_file SET deleted = 1, update_time = datetime('now') WHERE id = ?`)
    .bind(id)
    .run()
  await deleteFromR2(c.env, row.path)

  await kvDelete(c.env.CACHE, CACHE_KEYS.dashboardOverview)
  return ok(c, null, '删除成功')
})

export default files
