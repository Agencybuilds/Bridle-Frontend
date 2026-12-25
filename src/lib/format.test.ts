import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatRelativeTime, formatUtcTimestamp, shortenAddress } from './format'

describe('shortenAddress', () => {
  it('keeps the start and end of a long address', () => {
    expect(shortenAddress('GA3TOQO3RYBVTUAV2HRPSSMAZTCDUUWPNDTPSLI5N3BPE5PTNXKS4WSO')).toBe('GA3TO…S4WSO')
    expect(shortenAddress('GA3TOQO3RYBVTUAV2HRPSSMAZTCDUUWPNDTPSLI5N3BPE5PTNXKS4WSO', 6, 6)).toBe('GA3TOQ…KS4WSO')
  })

  it('leaves short strings alone', () => {
    expect(shortenAddress('GABC')).toBe('GABC')
  })
})

describe('formatRelativeTime', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('describes recent times relative to now', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'))
    expect(formatRelativeTime('2026-12-01T11:59:45.000Z')).toBe('just now')
    expect(formatRelativeTime('2026-12-01T11:55:00.000Z')).toMatch(/5 minutes ago/)
    expect(formatRelativeTime('2026-12-01T09:00:00.000Z')).toMatch(/3 hours ago/)
    expect(formatRelativeTime('2026-11-30T12:00:00.000Z')).toMatch(/yesterday/)
  })

  it('keeps describing older and future times relatively', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'))
    expect(formatRelativeTime('2026-11-20T12:00:00.000Z')).toMatch(/2 weeks ago/)
    expect(formatRelativeTime('2026-09-01T12:00:00.000Z')).toMatch(/3 months ago/)
    expect(formatRelativeTime('2024-12-01T12:00:00.000Z')).toMatch(/2 years ago/)
    expect(formatRelativeTime('2026-12-01T12:05:00.000Z')).toMatch(/in 5 minutes/)
  })

  it('accepts an explicit reference time', () => {
    expect(formatRelativeTime('2026-12-01T11:55:00.000Z', new Date('2026-12-01T12:00:00.000Z'))).toMatch(/5 minutes ago/)
  })
})

describe('formatUtcTimestamp', () => {
  it('formats the date and time in UTC regardless of local timezone', () => {
    expect(formatUtcTimestamp('2026-12-01T10:05:09.000Z')).toMatch(/Dec 1, 2026/)
    expect(formatUtcTimestamp('2026-12-01T10:05:09.000Z')).toMatch(/10:05:09 UTC/)
    expect(formatUtcTimestamp('2026-12-01T23:59:59.000Z')).toMatch(/23:59:59 UTC/)
  })
})
