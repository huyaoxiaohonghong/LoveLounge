import type { FileUploadResult } from '@lovelounge/shared'
import type { Bindings } from '../types/env'
import { normalizeAndValidateUrl } from './ai'

const ALLOWED_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'application/pdf': 'pdf'
}

const IMAGE_ONLY_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'])
const MAX_GENERATED_IMAGE_BYTES = 15 * 1024 * 1024

function matchesMagicBytes(bytes: Uint8Array, mime: string): boolean {
  switch (mime) {
    case 'image/png':
      return bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    case 'image/jpeg':
    case 'image/jpg':
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    case 'image/gif':
      return bytes.length >= 4 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38
    case 'image/webp':
      return (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      )
    case 'application/pdf':
      return bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d
    case 'video/mp4':
      return bytes.length >= 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70
    case 'video/webm':
      return bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3
    default:
      return false
  }
}

export function validateUploadPayload(
  bytes: Uint8Array,
  declaredMime: string,
  options?: { imageOnly?: boolean }
): { ok: true; mime: string; ext: string } | { ok: false; message: string } {
  const mime = declaredMime.split(';')[0].trim().toLowerCase()
  const ext = ALLOWED_EXTENSIONS[mime]
  if (!ext || (options?.imageOnly && !IMAGE_ONLY_MIMES.has(mime))) {
    return {
      ok: false,
      message: options?.imageOnly
        ? '仅支持 JPG / PNG / GIF / WebP 格式的安全图片'
        : '不支持的文件类型（仅允许安全图片、MP4/WebM 视频或 PDF）'
    }
  }
  if (!matchesMagicBytes(bytes, mime)) {
    return {
      ok: false,
      message: '文件内容与声明的格式不匹配，已拒绝上传'
    }
  }
  return { ok: true, mime: mime === 'image/jpg' ? 'image/jpeg' : mime, ext }
}

export function buildR2FileUrl(env: Bindings, key: string): string {
  const publicUrl = env.R2_PUBLIC_URL?.trim()
  if (publicUrl) {
    const normalized = publicUrl.endsWith('/') ? publicUrl.slice(0, -1) : publicUrl
    return `${normalized}/${key}`
  }
  return `/api/r2/${key}`
}

export function generateObjectKey(folder: string, _originalName: string, contentType: string): {
  key: string
  fileName: string
} {
  const now = new Date()
  const yyyy = now.getUTCFullYear()
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(now.getUTCDate()).padStart(2, '0')

  const normalizedMime = contentType.split(';')[0].trim().toLowerCase()
  const ext = ALLOWED_EXTENSIONS[normalizedMime] || 'bin'
  const fileName = `${crypto.randomUUID().replace(/-/g, '')}.${ext}`
  const key = `${folder}/${yyyy}/${mm}/${dd}/${fileName}`
  return { key, fileName }
}

export async function uploadFileToR2AndSave(
  env: Bindings,
  params: {
    data: ArrayBuffer | Uint8Array
    originalName: string
    contentType: string
    folder?: string
    userId?: number | null
  }
): Promise<FileUploadResult> {
  const folder = params.folder || 'uploads'
  const contentType = params.contentType || 'application/octet-stream'
  const bytes = params.data instanceof Uint8Array ? params.data : new Uint8Array(params.data)
  const { key, fileName } = generateObjectKey(folder, params.originalName, contentType)

  await env.BUCKET.put(key, bytes, {
    httpMetadata: {
      contentType,
      cacheControl: 'public, max-age=31536000, immutable'
    },
    customMetadata: {
      originalName: params.originalName
    }
  })

  const url = buildR2FileUrl(env, key)

  try {
    const insertRes = await env.DB.prepare(
      `INSERT INTO cms_file (name, original_name, path, url, size, type, storage_type, user_id, deleted)
       VALUES (?, ?, ?, ?, ?, ?, 'r2', ?, 0)`
    )
      .bind(fileName, params.originalName, key, url, bytes.byteLength, contentType, params.userId ?? null)
      .run()

    return {
      id: Number(insertRes.meta.last_row_id),
      name: fileName,
      originalName: params.originalName,
      url,
      size: bytes.byteLength,
      type: contentType,
      storageType: 'r2'
    }
  } catch (err) {
    await env.BUCKET.delete(key).catch(() => {})
    throw err
  }
}

export async function deleteFromR2(env: Bindings, key: string): Promise<void> {
  if (!key) return
  await env.BUCKET.delete(key)
}

export async function saveGeneratedImageToR2(
  env: Bindings,
  source: string,
  namePrefix: string,
  userId?: number | null
): Promise<FileUploadResult | null> {
  try {
    if (source.startsWith('data:image/')) {
      const match = source.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
      if (!match) return null
      const binary = atob(match[2])
      if (binary.length > MAX_GENERATED_IMAGE_BYTES) return null
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
      const checked = validateUploadPayload(bytes, match[1], { imageOnly: true })
      if (!checked.ok) return null
      return uploadFileToR2AndSave(env, {
        data: bytes,
        originalName: `${namePrefix}.${checked.ext}`,
        contentType: checked.mime,
        folder: 'ai-images',
        userId
      })
    }

    if (source.startsWith('http://') || source.startsWith('https://')) {
      const safeUrl = normalizeAndValidateUrl(source)
      const resp = await fetch(safeUrl, {
        redirect: 'error',
        signal: AbortSignal.timeout(20_000)
      })
      if (!resp.ok) return null
      const cl = Number(resp.headers.get('content-length') || 0)
      if (cl > MAX_GENERATED_IMAGE_BYTES) return null
      const rawMime = resp.headers.get('content-type') || 'image/png'
      const buffer = await resp.arrayBuffer()
      if (buffer.byteLength > MAX_GENERATED_IMAGE_BYTES) return null
      const bytes = new Uint8Array(buffer)
      const checked = validateUploadPayload(bytes, rawMime, { imageOnly: true })
      if (!checked.ok) return null
      return uploadFileToR2AndSave(env, {
        data: bytes,
        originalName: `${namePrefix}.${checked.ext}`,
        contentType: checked.mime,
        folder: 'ai-images',
        userId
      })
    }
  } catch {
    return null
  }
  return null
}
