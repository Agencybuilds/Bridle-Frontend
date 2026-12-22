import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  DEFAULT_SPEND_THRESHOLD,
  dismissPerAgentSpendAlert,
  dismissSpendAlert,
  isPerAgentSpendAlertDismissed,
  isSpendAlertDismissed,
  percentOfCap,
  perAgentSpendDismissalKey,
  perAgentSpendThresholdReached,
  readLastKillSwitch,
  readPerAgentThresholds,
  readSpendThreshold,
  spendDismissalKey,
  spendThresholdReached,
  subscribeToAlertSettings,
  writeLastKillSwitch,
} from '../lib/alerts'
import { usePolicyState } from './usePolicy'
import { useSpendSummary } from './useSpendSummary'

/** How often the shell re-reads policy so a kill-switch change made elsewhere shows up. */
const POLICY_ALERT_INTERVAL_MS = 15_000

export function useSpendThreshold() {
  return useSyncExternalStore(subscribeToAlertSettings, () => readSpendThreshold(), () => DEFAULT_SPEND_THRESHOLD)
}

export function usePerAgentThresholds() {
  return useSyncExternalStore(subscribeToAlertSettings, () => readPerAgentThresholds(), () => ({}))
}

export interface SpendAlert {
  percent: number
  threshold: number
  spent: number
  cap: number
  token: string
  dismiss: () => void
}

export interface PerAgentSpendAlert {
  agent: string
  percent: number
  threshold: number
  spent: number
  cap: number
  token: string
  dismiss: () => void
}

export interface KillSwitchAlert {
  active: boolean
  dismiss: () => void
}

export function useAlerts(): {
  spend: SpendAlert | null
  perAgentSpend: PerAgentSpendAlert[]
  killSwitch: KillSwitchAlert | null
} {
  const threshold = useSpendThreshold()
  const perAgentThresholds = usePerAgentThresholds()
  const summary = useSpendSummary()
  const policy = usePolicyState({ refetchInterval: POLICY_ALERT_INTERVAL_MS })
  const [, setDismissals] = useState(0)
  const [killSwitchChange, setKillSwitchChange] = useState<boolean | null>(null)
  const [observed, setObserved] = useState<{ owner: string; active: boolean } | null>(null)

  // Only a confirmed policy read counts. If GET /policy is missing or
  // failing, the kill-switch state is unknown and nothing is reported.
  const policyState = policy.data?.available ? policy.data.data : null
  const owner = policyState?.owner
  const killSwitchActive = policyState?.kill_switch_active
  if (owner !== undefined && killSwitchActive !== undefined && (observed?.owner !== owner || observed.active !== killSwitchActive)) {
    // Compare with what this page last saw, or on first read with what this
    // browser last saw. The first time ever there's nothing to compare with.
    const lastSeen = observed?.owner === owner ? observed.active : readLastKillSwitch(owner)
    setObserved({ owner, active: killSwitchActive })
    if (lastSeen !== null && lastSeen !== killSwitchActive) setKillSwitchChange(killSwitchActive)
  }
  useEffect(() => {
    if (owner !== undefined && killSwitchActive !== undefined) writeLastKillSwitch(owner, killSwitchActive)
  }, [owner, killSwitchActive])

  let spend: SpendAlert | null = null
  const data = summary.data
  if (data && threshold !== null && spendThresholdReached(data.total_spent, data.cap, threshold)) {
    const key = spendDismissalKey(data.period_start, threshold)
    if (!isSpendAlertDismissed(key)) {
      spend = {
        percent: percentOfCap(data.total_spent, data.cap) ?? threshold,
        threshold,
        spent: data.total_spent,
        cap: data.cap,
        token: data.token,
        dismiss: () => {
          dismissSpendAlert(key)
          setDismissals((n) => n + 1)
        },
      }
    }
  }

  const perAgentSpend: PerAgentSpendAlert[] = []
  if (data) {
    const agents = data.agents ?? []
    for (const agent of agents) {
      const agentThreshold = perAgentThresholds[agent.agent]
      if (agentThreshold === undefined) continue
      if (!perAgentSpendThresholdReached(agent.total_spent, agentThreshold)) continue
      const key = perAgentSpendDismissalKey(data.period_start, agent.agent, agentThreshold)
      if (isPerAgentSpendAlertDismissed(key)) continue
      perAgentSpend.push({
        agent: agent.agent,
        percent: percentOfCap(agent.total_spent, agent.cap) ?? agentThreshold,
        threshold: agentThreshold,
        spent: agent.total_spent,
        cap: agent.cap,
        token: data.token,
        dismiss: () => {
          dismissPerAgentSpendAlert(key)
          setDismissals((n) => n + 1)
        },
      })
    }
  }

  return {
    spend,
    perAgentSpend,
    killSwitch: killSwitchChange === null ? null : { active: killSwitchChange, dismiss: () => setKillSwitchChange(null) },
  }
}
