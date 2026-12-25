import { useEffect, useId, useState } from 'react'
import { formatRelativeTime, formatUtcTimestamp } from '../../lib/format'

const TICK_INTERVAL_MS = 30_000

/**
 * A machine-readable <time> that scans as relative time ("5 minutes ago")
 * and reveals the exact UTC timestamp on hover or keyboard focus.
 */
export function RelativeTime({ iso, className }: { iso: string; className?: string }) {
  const [now, setNow] = useState(() => Date.now())
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const tooltipId = useId()
  const showTooltip = hovered || focused

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS)
    return () => window.clearInterval(interval)
  }, [])

  return (
    <span
      className={`relative inline-flex${className ? ` ${className}` : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <time
        dateTime={iso}
        tabIndex={0}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-describedby={showTooltip ? tooltipId : undefined}
        className="cursor-help rounded-sm"
      >
        {formatRelativeTime(iso, now)}
      </time>
      {showTooltip && (
        <span
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs font-medium text-paper shadow-lg"
        >
          {formatUtcTimestamp(iso)}
        </span>
      )}
    </span>
  )
}
