import { describe, expect, it } from 'vitest'
import {
  formatShanghaiDateTime,
  parseUtcTimestampMs,
  shanghaiDateEndToUtc,
  shanghaiDateStartToUtc
} from '../src/lib/time'

describe('Asia/Shanghai (UTC+8) time helpers', () => {
  it('converts UTC DATETIME and ISO timestamps to Asia/Shanghai without DST distortion', () => {
    expect(formatShanghaiDateTime('2026-12-12 01:55:31')).toBe('2026-12-12 09:55:31')
    expect(formatShanghaiDateTime('2026-12-12 16:30:00')).toBe('2026-12-13 00:30:00')
    expect(formatShanghaiDateTime('2026-12-12T01:55:31.000Z')).toBe('2026-12-12 09:55:31')
    expect(formatShanghaiDateTime('')).toBe('')
  })

  it('parses SQLite UTC and ISO timestamps cleanly in UTC', () => {
    const expected = Date.UTC(2026, 11, 12, 1, 55, 31)
    expect(parseUtcTimestampMs('2026-12-12 01:55:31')).toBe(expected)
    expect(parseUtcTimestampMs('2026-12-12T01:55:31.000Z')).toBe(expected)
    expect(parseUtcTimestampMs('')).toBeNull()
    expect(parseUtcTimestampMs('not-a-date')).toBeNull()
  })

  it('converts Asia/Shanghai calendar bounds into UTC query strings', () => {
    expect(shanghaiDateStartToUtc('2026-12-12')).toBe('2026-12-11 16:00:00')
    expect(shanghaiDateEndToUtc('2026-12-12')).toBe('2026-12-12 15:59:59')
  })
})
