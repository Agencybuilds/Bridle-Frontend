import type { TransactionPage } from '../../api/types'
import { shortenAddress } from '../../lib/format'
import { describeRejection } from '../../lib/rejectionReasons'
import {
  computeVirtualWindow,
  DEFAULT_OVERSCAN_ROWS,
  DEFAULT_ROW_HEIGHT_PX,
  DEFAULT_VIEWPORT_HEIGHT_PX,
  shouldVirtualize,
} from '../../lib/virtualize'
import { isX402Payment } from '../../lib/x402'
import { FixShortcutLink } from '../common/FixShortcutLink'
import { MoneyAmount } from '../common/MoneyAmount'
import { RelativeTime } from '../common/RelativeTime'
import { StatusPill } from '../common/StatusPill'
import { X402Badge } from '../common/X402Badge'

function TransactionRow({ tx, ariaRowIndex }: { tx: TransactionOut; ariaRowIndex?: number }) {
  return (
    <tr aria-rowindex={ariaRowIndex}>
      <td className="px-4 py-2.5">
        <div className="flex flex-col items-start gap-1">
          <StatusPill status={tx.status} />
          {isX402Payment(tx) && <X402Badge />}
        </div>
      </td>
      <td className="px-4 py-2.5 font-medium text-ink">
        <MoneyAmount amount={tx.amount} token={tx.token} />
      </td>
      <td className="px-4 py-2.5 font-mono text-xs text-ink-muted" title={isX402Payment(tx) ? `x402 merchant ${tx.destination}` : tx.destination}>
        {shortenAddress(tx.destination, 6, 6)}
      </td>
      <td className="px-4 py-2.5 text-ink-muted">
        {tx.status === 'rejected' ? (
          <>
            {describeRejection(tx.rejection_reason)}
            <FixShortcutLink transaction={tx} className="mt-1 block text-xs" />
          </>
        ) : (
          '—'
        )}
      </td>
      <td className="px-4 py-2.5 whitespace-nowrap text-ink-muted">{formatTimestamp(tx.created_at)}</td>
    </tr>
  )
}

export function TransactionTable({ page, onPageChange }: { page: TransactionPage; onPageChange: (offset: number) => void }) {
  const from = page.total === 0 ? 0 : page.offset + 1
  const to = Math.min(page.offset + page.limit, page.total)
  const virtualized = shouldVirtualize(page.items.length)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)

  const viewportHeight = scrollContainerRef.current?.clientHeight || DEFAULT_VIEWPORT_HEIGHT_PX
  const virtualWindow = virtualized
    ? computeVirtualWindow({
        totalRows: page.items.length,
        scrollTop,
        viewportHeight,
        rowHeight: DEFAULT_ROW_HEIGHT_PX,
        overscan: DEFAULT_OVERSCAN_ROWS,
      })
    : null

  const visibleItems = virtualWindow ? page.items.slice(virtualWindow.startIndex, virtualWindow.endIndex) : page.items

  function handleScroll(event: UIEvent<HTMLDivElement>) {
    setScrollTop(event.currentTarget.scrollTop)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!virtualized || !virtualWindow) return
    const container = scrollContainerRef.current
    if (!container) return

    let nextTop: number | null = null
    if (event.key === 'PageDown') {
      nextTop = Math.min(virtualWindow.totalHeight, scrollTop + viewportHeight)
    } else if (event.key === 'PageUp') {
      nextTop = Math.max(0, scrollTop - viewportHeight)
    } else if (event.key === 'Home') {
      nextTop = 0
    } else if (event.key === 'End') {
      nextTop = Math.max(0, virtualWindow.totalHeight - viewportHeight)
    } else if (event.key === 'ArrowDown') {
      nextTop = Math.min(virtualWindow.totalHeight, scrollTop + DEFAULT_ROW_HEIGHT_PX)
    } else if (event.key === 'ArrowUp') {
      nextTop = Math.max(0, scrollTop - DEFAULT_ROW_HEIGHT_PX)
    }

    if (nextTop !== null) {
      event.preventDefault()
      container.scrollTop = nextTop
      setScrollTop(nextTop)
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-paper">
      <div
        ref={scrollContainerRef}
        onScroll={virtualized ? handleScroll : undefined}
        onKeyDown={virtualized ? handleKeyDown : undefined}
        tabIndex={virtualized ? 0 : undefined}
        role={virtualized ? 'region' : undefined}
        aria-label={virtualized ? 'Transactions table' : undefined}
        style={virtualized ? { maxHeight: `${DEFAULT_VIEWPORT_HEIGHT_PX}px` } : undefined}
        className={virtualized ? 'overflow-auto focus:outline-none focus:ring-2 focus:ring-accent' : 'overflow-x-auto'}
      >
        <table className="w-full text-sm" aria-rowcount={virtualized ? page.items.length + 1 : undefined}>
          <thead className={virtualized ? 'sticky top-0 z-10 bg-paper' : undefined}>
            <tr aria-rowindex={virtualized ? 1 : undefined} className="border-b border-border text-left text-xs uppercase tracking-wide text-ink-muted">
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Amount</th>
              <th className="px-4 py-2.5 font-medium">Destination</th>
              <th className="px-4 py-2.5 font-medium">Reason</th>
              <th className="px-4 py-2.5 font-medium">When</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {page.items.map((tx) => (
              <tr key={tx.id}>
                <td className="px-4 py-2.5">
                  <div className="flex flex-col items-start gap-1">
                    <StatusPill status={tx.status} />
                    {isX402Payment(tx) && <X402Badge />}
                  </div>
                </td>
                <td className="px-4 py-2.5 font-medium text-ink">
                  <MoneyAmount amount={tx.amount} token={tx.token} />
                </td>
                <td className="px-4 py-2.5 font-mono text-xs text-ink-muted" title={isX402Payment(tx) ? `x402 merchant ${tx.destination}` : tx.destination}>
                  {shortenAddress(tx.destination, 6, 6)}
                </td>
                <td className="px-4 py-2.5 text-ink-muted">
                  {tx.status === 'rejected' ? (
                    <>
                      {describeRejection(tx.rejection_reason)}
                      <FixShortcutLink transaction={tx} className="mt-1 block text-xs" />
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="px-4 py-2.5 whitespace-nowrap text-ink-muted">
                  <RelativeTime iso={tx.created_at} />
                </td>
              </tr>
            )}
            {visibleItems.map((tx, idx) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                ariaRowIndex={virtualWindow ? virtualWindow.startIndex + idx + 2 : undefined}
              />
            ))}
            {virtualWindow && virtualWindow.bottomSpacerHeight > 0 && (
              <tr aria-hidden="true">
                <td colSpan={5} style={{ height: `${virtualWindow.bottomSpacerHeight}px`, padding: 0, border: 0 }} />
              </tr>
            )}
            {page.items.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-ink-muted">
                  No transactions match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-ink-muted">
        <span>{page.total === 0 ? 'No results' : `${from}–${to} of ${page.total}`}</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page.offset === 0}
            onClick={() => onPageChange(Math.max(0, page.offset - page.limit))}
            className="rounded-md px-3 py-1.5 font-medium hover:bg-paper-muted disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={to >= page.total}
            onClick={() => onPageChange(page.offset + page.limit)}
            className="rounded-md px-3 py-1.5 font-medium hover:bg-paper-muted disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
