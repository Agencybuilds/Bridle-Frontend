import { useId } from 'react'
import { usePollingInterval } from '../../hooks/usePollingInterval'
import { POLLING_INTERVAL_OPTIONS, writePollingInterval } from '../../lib/polling'
import { Card } from '../common/Card'

function formatIntervalLabel(ms: number): string {
  const seconds = ms / 1_000
  return `Every ${seconds} seconds`
}

export function PollingSettingsCard() {
  const interval = usePollingInterval()
  const selectId = useId()
  const options: number[] = [...POLLING_INTERVAL_OPTIONS]
  if (interval !== false && !options.includes(interval)) options.push(interval)
  options.sort((a, b) => a - b)

  return (
    <Card title="Live refresh">
      <label htmlFor={selectId} className="block text-sm text-ink-muted">
        Refresh spend and policy status
      </label>
      <select
        id={selectId}
        value={interval === false ? 'off' : String(interval)}
        onChange={(event) => writePollingInterval(event.target.value === 'off' ? false : Number(event.target.value))}
        className="mt-1 rounded-md border border-border bg-paper px-3 py-2 text-sm text-ink"
      >
        {options.map((ms) => (
          <option key={ms} value={ms}>
            {formatIntervalLabel(ms)}
          </option>
        ))}
        <option value="off">Paused (manual refresh only)</option>
      </select>
      <p className="mt-3 text-xs text-ink-muted">
        Automatic refresh pauses whenever this tab is hidden to save battery and backend capacity, and resumes as soon as you
        return to the tab. Saved in this browser only.
      </p>
    </Card>
  )
}
