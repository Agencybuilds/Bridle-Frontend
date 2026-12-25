import { useId } from 'react'
import { useAgentSpendThresholds, useSpendThreshold } from '../../hooks/useAlerts'
import { SPEND_THRESHOLD_OPTIONS, writeAgentSpendThreshold, writeSpendThreshold } from '../../lib/alerts'
import { usePolicy } from '../../hooks/usePolicy'
import { Card } from '../common/Card'

export function AlertSettingsCard() {
  const threshold = useSpendThreshold()
  const agentThresholds = useAgentSpendThresholds()
  const { agents } = usePolicy()
  const selectId = useId()
  const agentSelectIdPrefix = useId()
  const options: number[] = [...SPEND_THRESHOLD_OPTIONS]
  // Keep a value set some other way (another tab, an older version) selectable.
  if (threshold !== null && !options.includes(threshold)) options.push(threshold)
  options.sort((a, b) => a - b)

  const agentOptions = (current: number | null): number[] => {
    const list: number[] = [...SPEND_THRESHOLD_OPTIONS]
    if (current !== null && !list.includes(current)) list.push(current)
    list.sort((a, b) => a - b)
    return list
  }

  return (
    <Card title="Alerts">
      <label htmlFor={selectId} className="block text-sm text-ink-muted">
        Warn me when today's spend reaches
      </label>
      <select
        id={selectId}
        value={threshold === null ? 'off' : String(threshold)}
        onChange={(event) => writeSpendThreshold(event.target.value === 'off' ? null : Number(event.target.value))}
        className="mt-1 rounded-md border border-border bg-paper px-3 py-2 text-sm text-ink"
      >
        {options.map((value) => (
          <option key={value} value={value}>
            {value}% of the daily cap
          </option>
        ))}
        <option value="off">Never (alert off)</option>
      </select>
      <p className="mt-3 text-xs text-ink-muted">
        Alerts show inside this dashboard while it's open, on every screen. You'll also see one when the emergency stop is
        turned on or off, including changes made from somewhere else since you last opened it. The setting is saved in this
        browser only. Bridle doesn't send email or push notifications.
      </p>

      <div className="mt-6 border-t border-border pt-4">
        <h3 className="text-sm font-medium text-ink">Per-agent spend alerts</h3>
        {agents.length === 0 ? (
          <p className="mt-2 text-xs text-ink-muted">No agents are registered yet. Add an agent to set a per-agent alert.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {agents.map((agent) => {
              const current = agentThresholds[agent.id] ?? null
              const selectIdForAgent = `${agentSelectIdPrefix}-${agent.id}`
              return (
                <li key={agent.id}>
                  <label htmlFor={selectIdForAgent} className="block text-sm text-ink-muted">
                    Warn me when {agent.name}'s daily spend reaches
                  </label>
                  <select
                    id={selectIdForAgent}
                    value={current === null ? 'off' : String(current)}
                    onChange={(event) =>
                      writeAgentSpendThreshold(
                        agent.id,
                        event.target.value === 'off' ? null : Number(event.target.value),
                      )
                    }
                    className="mt-1 rounded-md border border-border bg-paper px-3 py-2 text-sm text-ink"
                  >
                    {agentOptions(current).map((value) => (
                      <option key={value} value={value}>
                        {value}% of the daily cap
                      </option>
                    ))}
                    <option value="off">Never (alert off)</option>
                  </select>
                </li>
              )
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-ink-muted">
          Per-agent thresholds are saved in this browser only, just like the overall threshold above.
        </p>
      </div>
    </Card>
  )
}
