/**
 * Pure windowing math for virtualizing long transaction tables (> 200 rows)
 * without external dependencies.
 */

export const VIRTUALIZATION_THRESHOLD = 200
export const DEFAULT_ROW_HEIGHT_PX = 56
export const DEFAULT_OVERSCAN_ROWS = 8
export const DEFAULT_VIEWPORT_HEIGHT_PX = 560

export interface VirtualWindowInput {
  totalRows: number
  scrollTop: number
  viewportHeight: number
  rowHeight?: number
  overscan?: number
}

export interface VirtualWindow {
  /** Inclusive start index into the rows array. */
  startIndex: number
  /** Exclusive end index into the rows array. */
  endIndex: number
  topSpacerHeight: number
  bottomSpacerHeight: number
  totalHeight: number
}

export function shouldVirtualize(rowCount: number): boolean {
  return rowCount > VIRTUALIZATION_THRESHOLD
}

export function computeVirtualWindow({
  totalRows,
  scrollTop,
  viewportHeight,
  rowHeight = DEFAULT_ROW_HEIGHT_PX,
  overscan = DEFAULT_OVERSCAN_ROWS,
}: VirtualWindowInput): VirtualWindow {
  if (totalRows <= 0 || rowHeight <= 0) {
    return {
      startIndex: 0,
      endIndex: 0,
      topSpacerHeight: 0,
      bottomSpacerHeight: 0,
      totalHeight: 0,
    }
  }

  const totalHeight = totalRows * rowHeight
  const clampedScrollTop = Math.max(0, Math.min(scrollTop, Math.max(0, totalHeight - viewportHeight)))
  const visibleCount = Math.max(1, Math.ceil(viewportHeight / rowHeight))
  const firstVisible = Math.floor(clampedScrollTop / rowHeight)

  const startIndex = Math.max(0, firstVisible - overscan)
  const endIndex = Math.min(totalRows, firstVisible + visibleCount + overscan)

  return {
    startIndex,
    endIndex,
    topSpacerHeight: startIndex * rowHeight,
    bottomSpacerHeight: Math.max(0, (totalRows - endIndex) * rowHeight),
    totalHeight,
  }
}
