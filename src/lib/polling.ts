/**
 * Live-refresh polling preferences. Stored in this browser only (localStorage);
 * polling automatically pauses when the tab is hidden and resumes on focus via
 * TanStack Query's visibility/focus options.
 */

export const DEFAULT_POLLING_INTERVAL_MS = 5_000
export const POLICY_MIN_POLLING_INTERVAL_MS = 15_000
export const POLLING_INTERVAL_OPTIONS = [5_000, 15_000, 30_000, 60_000] as const

/** `false` disables automatic background polling (manual refresh only). */
export type PollingInterval = number | false

const POLLING_INTERVAL_KEY = 'bridle.polling.intervalMs'
const CHANGE_EVENT = 'bridle:polling-settings'

function safeGet(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null
  }
}

function safeSet(storage: Storage | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value)
  } catch {
    // Not persisted; setting still applies for this page load.
  }
}

const browserStorage = (): Storage | undefined => (typeof localStorage === 'undefined' ? undefined : localStorage)

export function readPollingInterval(storage = browserStorage()): PollingInterval {
  const raw = safeGet(storage, POLLING_INTERVAL_KEY)
  if (raw === 'off') return false
  const value = Number(raw)
  return raw !== null && Number.isInteger(value) && value >= 1_000 ? value : DEFAULT_POLLING_INTERVAL_MS
}

export function writePollingInterval(interval: PollingInterval, storage = browserStorage()): void {
  safeSet(storage, POLLING_INTERVAL_KEY, interval === false ? 'off' : String(interval))
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** For useSyncExternalStore: fires when the polling interval changes in this tab or another one. */
export function subscribeToPollingSettings(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** Policy alerts poll at least as slowly as POLICY_MIN_POLLING_INTERVAL_MS, or stay off when polling is paused. */
export function policyPollingInterval(interval: PollingInterval): PollingInterval {
  if (interval === false) return false
  return Math.max(interval, POLICY_MIN_POLLING_INTERVAL_MS)
}
