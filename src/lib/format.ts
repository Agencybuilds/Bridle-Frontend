const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  timeStyle: 'short',
})

const utcFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

const relativeTimeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

export function formatTimestamp(iso: string): string {
  return dateTimeFormatter.format(new Date(iso))
}

/** Full, unambiguous timestamp in UTC (e.g. for tooltips next to relative times). */
export function formatUtcTimestamp(iso: string): string {
  return `${utcFormatter.format(new Date(iso))} UTC`
}

export function formatRelativeTime(iso: string, now: number | Date = Date.now()): string {
  const date = new Date(iso)
  const nowMs = typeof now === 'number' ? now : now.getTime()
  const diffSeconds = Math.round((date.getTime() - nowMs) / 1000)

  if (Math.abs(diffSeconds) < 60) return 'just now'

  const diffMinutes = Math.round(diffSeconds / 60)
  if (Math.abs(diffMinutes) < 60) {
    return relativeTimeFormatter.format(diffMinutes, 'minute')
  }

  const diffHours = Math.round(diffMinutes / 60)
  if (Math.abs(diffHours) < 24) {
    return relativeTimeFormatter.format(diffHours, 'hour')
  }

  const diffDays = Math.round(diffHours / 24)
  if (Math.abs(diffDays) < 7) {
    return relativeTimeFormatter.format(diffDays, 'day')
  }
  if (Math.abs(diffDays) < 30) {
    return relativeTimeFormatter.format(Math.round(diffDays / 7), 'week')
  }
  if (Math.abs(diffDays) < 365) {
    return relativeTimeFormatter.format(Math.round(diffDays / 30), 'month')
  }
  return relativeTimeFormatter.format(Math.round(diffDays / 365), 'year')
}

export function formatTimeOnly(iso: string): string {
  return timeFormatter.format(new Date(iso))
}

export function shortenAddress(address: string, lead = 5, trail = 5): string {
  if (address.length <= lead + trail + 1) return address
  return `${address.slice(0, lead)}…${address.slice(-trail)}`
}
