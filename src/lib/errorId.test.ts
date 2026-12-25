import { describe, expect, it } from 'vitest'
import { createErrorId } from './errorId'

describe('createErrorId', () => {
  it('is short enough to read out and different each time', () => {
    const ids = Array.from({ length: 50 }, createErrorId)
    for (const id of ids) expect(id).toMatch(/^BR-[0-9A-F]{4}-[0-9A-F]{4}$/)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
