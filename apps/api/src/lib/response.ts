import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import type { ApiResponse, PageResult } from '@lovelounge/shared'

export function ok<T>(c: Context, data: T, message = 'success', status: ContentfulStatusCode = 200) {
  const payload: ApiResponse<T> = {
    code: 200,
    message,
    data,
    timestamp: Date.now()
  }
  return c.json(payload, status)
}

export function fail(
  c: Context,
  message: string,
  code = 400,
  httpStatus?: ContentfulStatusCode
) {
  const status = (httpStatus ?? (code >= 400 && code <= 599 ? code : 400)) as ContentfulStatusCode
  const payload: ApiResponse<null> = {
    code,
    message,
    data: null,
    timestamp: Date.now()
  }
  return c.json(payload, status)
}

export function buildPageResult<T>(
  current: number,
  size: number,
  total: number,
  records: T[]
): PageResult<T> {
  const safeSize = Math.max(1, size)
  return {
    current,
    size: safeSize,
    total,
    pages: Math.ceil(total / safeSize),
    records
  }
}
