const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  timeStyle: 'short',
})

const utcDateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

const localDateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatTimestamp(iso: string): string {
  return dateTimeFormatter.format(new Date(iso))
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso)
  const diffMs = date.getTime() - Date.now()
  const diffMinutes = Math.round(diffMs / 60_000)

  if (Math.abs(diffMinutes) < 1) return 'just now'
  if (Math.abs(diffMinutes) < 60) {
    return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(diffMinutes, 'minute')
  }
  const diffHours = Math.round(diffMinutes / 60)
  if (Math.abs(diffHours) < 24) {
    return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(diffHours, 'hour')
  }
  const diffDays = Math.round(diffHours / 24)
  if (Math.abs(diffDays) < 7) {
    return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(diffDays, 'day')
  }
  return dateTimeFormatter.format(date)
}

export function formatTimeOnly(iso: string): string {
  return timeFormatter.format(new Date(iso))
}

export function shortenAddress(address: string, lead = 5, trail = 5): string {
  if (address.length <= lead + trail + 1) return address
  return `${address.slice(0, lead)}…${address.slice(-trail)}`
}

/**
 * Returns the next UTC midnight strictly after the given instant.
 * Uses the UTC calendar date so the result is independent of the viewer's
 * timezone and of DST transitions.
 */
export function nextUtcMidnight(from: Date = new Date()): Date {
  const year = from.getUTCFullYear()
  const month = from.getUTCMonth()
  const day = from.getUTCDate()
  return new Date(Date.UTC(year, month, day + 1, 0, 0, 0, 0))
}

/**
 * Formats an instant in UTC and in the viewer's local timezone.
 * Intl.DateTimeFormat handles DST correctly for the local rendering.
 */
export function formatResetTimes(resetAt: Date): { utc: string; local: string } {
  return {
    utc: utcDateTimeFormatter.format(resetAt),
    local: localDateTimeFormatter.format(resetAt),
  }
}

/**
 * Formats the duration until `target` as an accessible, human-readable
 * countdown (e.g. "5 hours 12 minutes"). All arithmetic is done in UTC epoch
 * milliseconds.
 */
export function formatCountdown(target: Date, from: Date = new Date()): string {
  const diffMs = Math.max(0, target.getTime() - from.getTime())
  const totalMinutes = Math.floor(diffMs / 60_000)
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60

  const parts: string[] = []
  if (days > 0) parts.push(`${days} ${days === 1 ? 'day' : 'days'}`)
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`)
  if (minutes > 0 || parts.length === 0) {
    parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`)
  }
  return parts.join(' ')
}