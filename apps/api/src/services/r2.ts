import type { FileUploadResult } from '@lovelounge/shared'
import type { Bindings } from '../types/env'

const ALLOWED_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'application/pdf': 'pdf'
}

export function buildR2FileUrl(env: Bindings, key: string): string {
  const publicUrl = env.R2_PUBLIC_URL?.trim()
  if (publicUrl) {
    const normalized = publicUrl.endsWith('/') ? publicUrl.slice(0, -1) : publicUrl
    return `${normalized}/${key}`
  }
  return `/api/r2/${key}`
}

export function generateObjectKey(folder: string, originalName: string, contentType: string): {
  key: string
  fileName: string
} {
  const now = new Date()
  const yyyy = now.getUTCFullYear()
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(now.getUTCDate()).padStart(2, '0')

  const dotIdx = originalName.lastIndexOf('.')
  const extFromName = dotIdx > 0 ? originalName.slice(dotIdx + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : ''
  const ext = extFromName || ALLOWED_EXTENSIONS[contentType] || 'bin'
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
      const contentType = match[1]
      const binary = atob(match[2])
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
      const ext = ALLOWED_EXTENSIONS[contentType] || 'png'
      return uploadFileToR2AndSave(env, {
        data: bytes,
        originalName: `${namePrefix}.${ext}`,
        contentType,
        folder: 'ai-images',
        userId
      })
    }

    if (source.startsWith('http://') || source.startsWith('https://')) {
      const resp = await fetch(source)
      if (!resp.ok) return null
      const contentType = resp.headers.get('content-type') || 'image/png'
      const buffer = await resp.arrayBuffer()
      const ext = ALLOWED_EXTENSIONS[contentType.split(';')[0].trim()] || 'png'
      return uploadFileToR2AndSave(env, {
        data: buffer,
        originalName: `${namePrefix}.${ext}`,
        contentType: contentType.split(';')[0].trim(),
        folder: 'ai-images',
        userId
      })
    }
  } catch {
    return null
  }
  return null
}
