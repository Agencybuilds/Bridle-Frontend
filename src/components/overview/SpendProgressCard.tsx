import { useEffect, useMemo, useState } from 'react'
import type { SpendSummary } from '../../api/types'
import { spentFraction } from '../../lib/decimal'
import { Card } from '../common/Card'
import { MoneyAmount } from '../common/MoneyAmount'
import { SpendProgressBar } from '../common/SpendProgressBar'

const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS

function nextUtcMidnight(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1))
}

function formatUtcTime(date: Date): string {
  const hh = String(date.getUTCHours()).padStart(2, '0')
  const mm = String(date.getUTCMinutes()).padStart(2, '0')
  return `${hh}:${mm} UTC`
}

function formatLocalTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${hh}:${mm} local`
}

function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return 'less than a minute'
  const totalMinutes = Math.ceil(msRemaining / MINUTE_MS)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  const parts: string[] = []
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`)
  if (minutes > 0 || hours === 0) parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`)
  return parts.join(' ')
}

export function SpendProgressCard({ summary }: { summary: SpendSummary }) {
  const fraction = spentFraction(summary.total_spent, summary.cap)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date())
    }, MINUTE_MS)
    return () => window.clearInterval(id)
  }, [])

  const resetAt = useMemo(() => nextUtcMidnight(now), [now])
  const msRemaining = resetAt.getTime() - now.getTime()
  const countdown = formatCountdown(msRemaining)
  const resetLabel = `Resets at ${formatUtcTime(resetAt)} (${formatLocalTime(resetAt)}) — in ${countdown}`

  return (
    <Card title="Today's spending">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="text-2xl font-semibold text-ink">
          <MoneyAmount amount={summary.total_spent} token={summary.token} />
        </p>
        <p className="text-sm text-ink-muted">
          of <MoneyAmount amount={summary.cap} token={summary.token} /> daily cap
        </p>
      </div>
      <SpendProgressBar fraction={fraction} />
      <p className="mt-3 text-sm text-ink-muted">
        <MoneyAmount amount={summary.remaining} token={summary.token} /> remaining today
      </p>
      <p className="mt-1 text-sm text-ink-muted" role="timer" aria-live="polite">
        {resetLabel}
      </p>
    </Card>
  )
}