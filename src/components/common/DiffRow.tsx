import { formatMoney } from '../../lib/formatMoney'

/** "Old value → new value" line shown before any policy change is confirmed. */
export function DiffRow({
  label,
  from,
  to,
  sentence,
}: {
  label: string
  from: string
  to: string
  sentence?: string
}) {
  return (
    <div className="flex flex-col gap-1 rounded-md bg-paper-muted px-3 py-2 text-sm">
      {sentence ? (
        <p className="text-ink" aria-label={`${label}: ${sentence}`}>
          {sentence}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <span className="text-ink-muted">{label}</span>
        <span className="font-medium text-ink">
          {from} <span className="text-ink-muted" aria-hidden="true">→</span> {to}
        </span>
      </div>
    </div>
  )
}

export type PolicyAction =
  | { type: 'dailyCap'; from: string; to: string; asset: string }
  | { type: 'perCallMax'; from: string; to: string; asset: string }
  | { type: 'allowlistAdd'; address: string }
  | { type: 'allowlistRemove'; address: string }
  | { type: 'agentAdd'; address: string }
  | { type: 'agentRemove'; address: string }
  | { type: 'killSwitch'; enabled: boolean }
  | { type: 'ownershipTransfer'; from: string; to: string }

function verbFor(from: string, to: string): string {
  try {
    const fromNum = formatMoney(from, '')
    const toNum = formatMoney(to, '')
    if (toNum.greaterThan(fromNum)) return 'Raise'
    if (toNum.lessThan(fromNum)) return 'Lower'
    return 'Set'
  } catch {
    return 'Set'
  }
}

/** Human-readable sentence describing a single policy action. */
export function formatPolicyAction(action: PolicyAction): string {
  switch (action.type) {
    case 'dailyCap': {
      const verb = verbFor(action.from, action.to)
      return `${verb} the daily cap from ${formatMoney(action.from, action.asset)} to ${formatMoney(action.to, action.asset)}`
    }
    case 'perCallMax': {
      const verb = verbFor(action.from, action.to)
      return `${verb} the per-call maximum from ${formatMoney(action.from, action.asset)} to ${formatMoney(action.to, action.asset)}`
    }
    case 'allowlistAdd':
      return `Add ${action.address} to the allowlist`
    case 'allowlistRemove':
      return `Remove ${action.address} from the allowlist`
    case 'agentAdd':
      return `Add agent ${action.address}`
    case 'agentRemove':
      return `Remove agent ${action.address}`
    case 'killSwitch':
      return action.enabled ? 'Enable the kill switch' : 'Disable the kill switch'
    case 'ownershipTransfer':
      return `Transfer ownership from ${action.from} to ${action.to}`
  }
}