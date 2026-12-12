// Asia/Shanghai (UTC+8, fixed offset without DST) formatting & range conversion helpers

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function formatUtcDateParts(ms: number): string {
  const d = new Date(ms)
  return (
    `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ` +
    `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`
  )
}

/**
 * Convert SQLite/D1 UTC timestamps ('YYYY-MM-DD HH:MM:SS' or ISO-8601) into Asia/Shanghai ('YYYY-MM-DD HH:MM:SS').
 */
export function formatShanghaiDateTime(raw?: unknown): string {
  if (raw == null || raw === '') return ''
  if (raw instanceof Date) {
    return Number.isFinite(raw.getTime()) ? formatUtcDateParts(raw.getTime() + SHANGHAI_OFFSET_MS) : ''
  }
  const str = String(raw).trim()
  if (!str) return ''

  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(str)) {
    const ms = Date.parse(`${str.replace(' ', 'T')}Z`)
    return Number.isFinite(ms) ? formatUtcDateParts(ms + SHANGHAI_OFFSET_MS) : str
  }

  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) {
    const ms = Date.parse(str)
    return Number.isFinite(ms) ? formatUtcDateParts(ms + SHANGHAI_OFFSET_MS) : str
  }

  return str
}

export function nowShanghaiDateTime(): string {
  return formatUtcDateParts(Date.now() + SHANGHAI_OFFSET_MS)
}

export function nowShanghaiDate(): string {
  return nowShanghaiDateTime().slice(0, 10)
}

/**
 * Rolling last `count` calendar dates in Asia/Shanghai (oldest -> newest, inclusive of today).
 */
export function getShanghaiRollingDays(count: number): string[] {
  const shanghaiNow = new Date(Date.now() + SHANGHAI_OFFSET_MS)
  const days: string[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(
      Date.UTC(
        shanghaiNow.getUTCFullYear(),
        shanghaiNow.getUTCMonth(),
        shanghaiNow.getUTCDate() - i
      )
    )
    days.push(`${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`)
  }
  return days
}

/**
 * Convert an Asia/Shanghai date ('YYYY-MM-DD') start of day (00:00:00+08:00) to SQLite UTC ('YYYY-MM-DD HH:MM:SS').
 */
export function shanghaiDateStartToUtc(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr
  const ms = Date.parse(`${dateStr}T00:00:00+08:00`)
  return Number.isFinite(ms) ? formatUtcDateParts(ms) : dateStr
}

/**
 * Convert an Asia/Shanghai date ('YYYY-MM-DD') end of day (23:59:59+08:00) to SQLite UTC ('YYYY-MM-DD HH:MM:SS').
 */
export function shanghaiDateEndToUtc(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return `${dateStr} 23:59:59`
  const ms = Date.parse(`${dateStr}T23:59:59+08:00`)
  return Number.isFinite(ms) ? formatUtcDateParts(ms) : `${dateStr} 23:59:59`
}
