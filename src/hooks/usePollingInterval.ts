import { useSyncExternalStore } from 'react'
import { DEFAULT_POLLING_INTERVAL_MS, type PollingInterval, readPollingInterval, subscribeToPollingSettings } from '../lib/polling'

export function usePollingInterval(): PollingInterval {
  return useSyncExternalStore(subscribeToPollingSettings, () => readPollingInterval(), () => DEFAULT_POLLING_INTERVAL_MS)
}
