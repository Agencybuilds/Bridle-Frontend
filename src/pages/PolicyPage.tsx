import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { buildAddAllowlistEntryTx, buildKillSwitchTx, buildRemoveAllowlistEntryTx, buildSetDailyCapTx, buildSetPerCallMaxTx } from '../api/policy'
import { ErrorState } from '../components/common/ErrorState'
import { LoadingState } from '../components/common/LoadingState'
import { AllowlistManager } from '../components/policy/AllowlistManager'
import { AmountLimitCard } from '../components/policy/AmountLimitCard'
import { KillSwitchToggle } from '../components/policy/KillSwitchToggle'
import { PolicyUnavailableNotice } from '../components/policy/PolicyUnavailableNotice'
import { useWallet } from '../context/walletState'
import { usePolicyState } from '../hooks/usePolicy'
import { useSignAndSubmitPolicyTx } from '../hooks/usePolicyMutation'
import { dailyCapNeeded, parsePolicyFix } from '../lib/blockedFix'
import { describeError } from '../lib/userMessage'

export function PolicyPage() {
  const policy = usePolicyState()
  const { address, isViewer } = useWallet()
  const mutation = useSignAndSubmitPolicyTx()

  // A blocked-payment shortcut (see lib/blockedFix.ts) arrives as ?fix=...
  // Read it once, then drop it from the URL so a reload doesn't reopen it.
  const [searchParams, setSearchParams] = useSearchParams()
  const [fix] = useState(() => (isViewer ? null : parsePolicyFix(searchParams)))
  useEffect(() => {
    if (searchParams.has('fix')) setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  if (policy.isLoading) return <LoadingState label="Loading policy…" />
  if (policy.isError) return <ErrorState message={describeError(policy.error)} onRetry={() => policy.refetch()} />
  if (!policy.data) return null
  if (!policy.data.available) return <PolicyUnavailableNotice />
  if (!address && !isViewer) return null

  const state = policy.data.data
  const errorMessage = mutation.isError ? describeError(mutation.error) : null

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-ink">Policy</h1>

      {isViewer && (
        <p role="note" className="rounded-lg border border-border bg-paper-muted px-4 py-3 text-sm text-ink-muted">
          Read-only view — connect the policy owner's wallet to change limits, destinations, or the emergency stop.
        </p>
      )}

      <AmountLimitCard
        title="Daily cap"
        helpText="The most the agent can spend in a UTC day, across all destinations."
        currentSmallestUnit={state.daily_cap}
        token={state.token}
        readOnly={isViewer}
        suggestion={
          fix?.kind === 'daily-cap'
            ? {
                smallestUnit: dailyCapNeeded(state.spent_today, fix.amount),
                reason: "A payment was blocked because it would have gone over today's cap. This is today's spend so far plus that payment.",
              }
            : undefined
        }
        saving={mutation.isPending}
        saveError={errorMessage}
        onSave={async (value) => {
          if (!address) return
          await mutation.mutateAsync(() => buildSetDailyCapTx({ daily_cap: value, owner_public_key: address }))
        }}
      />

      <AmountLimitCard
        title="Per-call max"
        helpText="The most the agent can spend in a single payment."
        currentSmallestUnit={state.per_call_max}
        token={state.token}
        readOnly={isViewer}
        suggestion={
          fix?.kind === 'per-call-max'
            ? { smallestUnit: fix.amount, reason: "A payment was blocked because it was larger than the per-call max. This is that payment's amount." }
            : undefined
        }
        saving={mutation.isPending}
        saveError={errorMessage}
        onSave={async (value) => {
          if (!address) return
          await mutation.mutateAsync(() => buildSetPerCallMaxTx({ per_call_max: value, owner_public_key: address }))
        }}
      />

      <AllowlistManager
        allowlist={state.allowlist}
        readOnly={isViewer}
        suggestedDestination={fix?.kind === 'allowlist' ? fix.destination : undefined}
        saving={mutation.isPending}
        error={errorMessage}
        onAdd={async (destination, category) => {
          if (!address) return
          await mutation.mutateAsync(() => buildAddAllowlistEntryTx({ destination, category, owner_public_key: address }))
        }}
        onRemove={async (destination) => {
          if (!address) return
          await mutation.mutateAsync(() => buildRemoveAllowlistEntryTx({ destination, owner_public_key: address }))
        }}
      />

      <KillSwitchToggle
        active={state.kill_switch_active}
        readOnly={isViewer}
        reviewRequested={fix?.kind === 'kill-switch'}
        saving={mutation.isPending}
        error={errorMessage}
        onToggle={async (next) => {
          if (!address) return
          await mutation.mutateAsync(() => buildKillSwitchTx({ active: next, owner_public_key: address }))
        }}
      />
    </div>
  )
}
