import { afterEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_POLLING_INTERVAL_MS,
  POLICY_MIN_POLLING_INTERVAL_MS,
  policyPollingInterval,
  readPollingInterval,
  subscribeToPollingSettings,
  writePollingInterval,
} from './polling'

describe('polling settings', () => {
  afterEach(() => {
    localStorage.clear()
  })

  it('defaults to 5000ms when unset or invalid', () => {
    expect(readPollingInterval()).toBe(DEFAULT_POLLING_INTERVAL_MS)
    localStorage.setItem('bridle.polling.intervalMs', 'not-a-number')
    expect(readPollingInterval()).toBe(DEFAULT_POLLING_INTERVAL_MS)
    localStorage.setItem('bridle.polling.intervalMs', '500')
    expect(readPollingInterval()).toBe(DEFAULT_POLLING_INTERVAL_MS)
  })

  it('persists numeric intervals and paused ("off") state', () => {
    writePollingInterval(30_000)
    expect(readPollingInterval()).toBe(30_000)

    writePollingInterval(false)
    expect(readPollingInterval()).toBe(false)
  })

  it('notifies subscribers when updated', () => {
    let calls = 0
    const unsubscribe = subscribeToPollingSettings(() => {
      calls += 1
    })
    writePollingInterval(15_000)
    expect(calls).toBe(1)
    unsubscribe()
    writePollingInterval(60_000)
    expect(calls).toBe(1)
  })

  it('scales policy polling interval and respects paused mode', () => {
    expect(policyPollingInterval(5_000)).toBe(POLICY_MIN_POLLING_INTERVAL_MS)
    expect(policyPollingInterval(30_000)).toBe(30_000)
    expect(policyPollingInterval(false)).toBe(false)
  })
})
