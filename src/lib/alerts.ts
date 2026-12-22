import Decimal from 'decimal.js'

/**
 * In-app alerts: today's spend crossing a threshold of the daily cap, and
 * the emergency stop changing. Settings live in this browser only
 * (localStorage); nothing is sent anywhere.
 */

export const DEFAULT_SPEND_THRESHOLD = 80
export const SPEND_THRESHOLD_OPTIONS = [50, 75, 80, 90, 100] as const
/** null means the spend alert is off. */
export type SpendThreshold = number | null

const THRESHOLD_KEY = 'bridle.alerts.spendThresholdPercent'
const PER_AGENT_THRESHOLDS_KEY = 'bridle.alerts.perAgentThresholds.v1'
const DISMISSED_SPEND_KEY = 'bridle.alerts.dismissedSpend'
const KILL_SWITCH_KEY = 'bridle.alerts.lastKillSwitch'
const CHANGE_EVENT = 'bridle:alert-settings'

function safeGet(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null // storage blocked (private mode, policy): fall back to defaults
  }
}

function safeSet(storage: Storage | undefined, key: string, value: string): void {
  try {
    storage?.setItem(key, value)
  } catch {
    // Not persisted; the alert still works for this page load.
  }
}

const browserStorage = (): Storage | undefined => (typeof localStorage === 'undefined' ? undefined : localStorage)

export function readSpendThreshold(storage = browserStorage()): SpendThreshold {
  const raw = safeGet(storage, THRESHOLD_KEY)
  if (raw === 'off') return null
  const value = Number(raw)
  return raw !== null && Number.isInteger(value) && value >= 1 && value <= 100 ? value : DEFAULT_SPEND_THRESHOLD
}

export function writeSpendThreshold(threshold: SpendThreshold, storage = browserStorage()): void {
  safeSet(storage, THRESHOLD_KEY, threshold === null ? 'off' : String(threshold))
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** Per-agent thresholds keyed by agent address. A missing entry means no per-agent alert. */
export type PerAgentThresholds = Record<string, SpendThreshold>

function isValidThreshold(value: unknown): value is SpendThreshold {
  return value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 100)
}

export function readPerAgentThresholds(storage = browserStorage()): PerAgentThresholds {
  const raw = safeGet(storage, PER_AGENT_THRESHOLDS_KEY)
  if (raw === null) return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return {} // corrupt JSON: fall back to no per-agent thresholds
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {}
  const result: PerAgentThresholds = {}
  for (const [agent, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (agent.length > 0 && isValidThreshold(value)) result[agent] = value
  }
  return result
}

export function writePerAgentThresholds(thresholds: PerAgentThresholds, storage = browserStorage()): void {
  const clean: PerAgentThresholds = {}
  for (const [agent, value] of Object.entries(thresholds)) {
    if (agent.length > 0 && isValidThreshold(value)) clean[agent] = value
  }
  safeSet(storage, PER_AGENT_THRESHOLDS_KEY, JSON.stringify(clean))
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** For useSyncExternalStore: fires when the threshold changes in this tab or another one. */
export function subscribeToAlertSettings(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** Whole percent of the cap spent, rounded down (so 79.99% never reads as 80%). Null when there is no cap. */
export function percentOfCap(spent: number | string, cap: number | string): number | null {
  const capDecimal = new Decimal(cap)
  if (capDecimal.lessThanOrEqualTo(0)) return null
  return new Decimal(spent).times(100).div(capDecimal).floor().toNumber()
}

export function spendThresholdReached(spent: number | string, cap: number | string, threshold: SpendThreshold): boolean {
  if (threshold === null) return false
  const capDecimal = new Decimal(cap)
  if (capDecimal.lessThanOrEqualTo(0)) return false
  // Exact comparison: spent * 100 >= cap * threshold.
  return new Decimal(spent).times(100).greaterThanOrEqualTo(capDecimal.times(threshold))
}

/** Exact per-agent comparison: spent * 100 >= cap * threshold. Null threshold means off. */
export function agentSpendThresholdReached(
  spent: number | string,
  cap: number | string,
  threshold: SpendThreshold,
): boolean {
  if (threshold === null) return false
  const capDecimal = new Decimal(cap)
  if (capDecimal.lessThanOrEqualTo(0)) return false
  return new Decimal(spent).times(100).greaterThanOrEqualTo(capDecimal.times(threshold))
}

/** A dismissal lasts for one policy day at one threshold, so tomorrow (or a new threshold) can alert again. */
export function spendDismissalKey(periodStart: string, threshold: number): string {
  return `${periodStart}|${threshold}`
}

/** Per-agent dismissals are scoped to the agent as well as the day and threshold. */
export function agentSpendDismissalKey(periodStart: string, agent: string, threshold: number): string {
  return `${periodStart}|${agent}|${threshold}`
}

export function isSpendAlertDismissed(key: string, storage = browserStorage()): boolean {
  return safeGet(storage, DISMISSED_SPEND_KEY) === key
}

export function dismissSpendAlert(key: string, storage = browserStorage()): void {
  safeSet(storage, DISMISSED_SPEND_KEY, key)
}

/**
 * The emergency-stop state this browser last saw for this policy owner, so
 * a change made elsewhere (another device, the CLI) is reported when the
 * dashboard opens, not only while it is open.
 */
export function readLastKillSwitch(owner: string, storage = browserStorage()): boolean | null {
  const raw = safeGet(storage, `${KILL_SWITCH_KEY}.${owner}`)
  return raw === 'on' ? true : raw === 'off' ? false : null
}

export function writeLastKillSwitch(owner: string, active: boolean, storage = browserStorage()): void {
  safeSet(storage, `${KILL_SWITCH_KEY}.${owner}`, active ? 'on' : 'off')
}
