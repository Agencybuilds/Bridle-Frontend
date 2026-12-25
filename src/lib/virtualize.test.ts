import { describe, expect, it } from 'vitest'
import { computeVirtualWindow, shouldVirtualize, VIRTUALIZATION_THRESHOLD } from './virtualize'

describe('virtualize', () => {
  it('enables virtualization only above 200 rows', () => {
    expect(shouldVirtualize(0)).toBe(false)
    expect(shouldVirtualize(VIRTUALIZATION_THRESHOLD)).toBe(false)
    expect(shouldVirtualize(VIRTUALIZATION_THRESHOLD + 1)).toBe(true)
  })

  it('computes initial window and spacers accurately', () => {
    const win = computeVirtualWindow({
      totalRows: 1_000,
      scrollTop: 0,
      viewportHeight: 560,
      rowHeight: 56,
      overscan: 5,
    })

    expect(win.startIndex).toBe(0)
    expect(win.endIndex).toBe(15)
    expect(win.topSpacerHeight).toBe(0)
    expect(win.bottomSpacerHeight).toBe((1_000 - 15) * 56)
    expect(win.totalHeight).toBe(56_000)
  })

  it('shifts window on scroll and clamps to bounds', () => {
    const mid = computeVirtualWindow({
      totalRows: 1_000,
      scrollTop: 56 * 200,
      viewportHeight: 560,
      rowHeight: 56,
      overscan: 4,
    })
    expect(mid.startIndex).toBe(196)
    expect(mid.endIndex).toBe(214)
    expect(mid.topSpacerHeight).toBe(196 * 56)

    const end = computeVirtualWindow({
      totalRows: 1_000,
      scrollTop: 999_999,
      viewportHeight: 560,
      rowHeight: 56,
      overscan: 4,
    })
    expect(end.endIndex).toBe(1_000)
    expect(end.bottomSpacerHeight).toBe(0)
  })

  it('handles empty list safely', () => {
    const empty = computeVirtualWindow({ totalRows: 0, scrollTop: 100, viewportHeight: 560 })
    expect(empty).toEqual({
      startIndex: 0,
      endIndex: 0,
      topSpacerHeight: 0,
      bottomSpacerHeight: 0,
      totalHeight: 0,
    })
  })
})
