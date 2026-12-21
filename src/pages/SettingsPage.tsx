import { buildAddAgentTx, buildRemoveAgentTx } from '../api/policy'
import { Card } from '../components/common/Card'
import { ErrorState } from '../components/common/ErrorState'
import { LoadingState } from '../components/common/LoadingState'
import { AlertSettingsCard } from '../components/settings/AlertSettingsCard'
import { PollingSettingsCard } from '../components/settings/PollingSettingsCard'
import { AgentManager } from '../components/policy/AgentManager'
import { PolicyUnavailableNotice } from '../components/policy/PolicyUnavailableNotice'
import { useWallet } from '../context/walletState'
import { EXPECTED_NETWORK_NAME, isExpectedNetwork, networkName } from '../lib/network'
import { usePolicyState } from '../hooks/usePolicy'
import { useSignAndSubmitPolicyTx } from '../hooks/usePolicyMutation'
import { describeError } from '../lib/userMessage'

export function SettingsPage() {
  const policy = usePolicyState()
  const { address, isViewer, networkPassphrase, disconnect } = useWallet()
  const mutation = useSignAndSubmitPolicyTx()

  const errorMessage = mutation.isError ? describeError(mutation.error) : null

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold text-ink">Settings</h1>

      <Card title="Session">
        {isViewer ? (
          <div className="flex items-center justify-between gap-3 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-ink">Read-only viewer mode</p>
              <p className="mt-1 text-xs text-ink-muted">
                No wallet is connected. Policy editing and transaction signing are hidden.
              </p>
            </div>
            <button type="button" onClick={disconnect} className="shrink-0 rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-paper-muted">
              Exit viewer
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="text-ink-muted">Connected wallet</p>
                <p className="truncate font-mono text-ink">{address}</p>
              </div>
              <button type="button" onClick={disconnect} className="shrink-0 rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-paper-muted">
                Disconnect
              </button>
            </div>
            <p className="mt-3 text-xs text-ink-muted">
              This dashboard signs on <strong className="text-ink">{EXPECTED_NETWORK_NAME}</strong>. Freighter is on{' '}
              <strong className="text-ink">{networkName(networkPassphrase)}</strong>
              {isExpectedNetwork(networkPassphrase) ? '.' : ', so signing is blocked. Switch networks in the Freighter extension.'}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Disconnecting only clears this app's session. To fully revoke Bridle's access, remove this site from Freighter's own connected-sites list.
            </p>
          </>
        )}
      </Card>

      <AlertSettingsCard />
      <PollingSettingsCard />

      {policy.isLoading ? (
        <LoadingState label="Loading agents…" />
      ) : policy.isError ? (
        <ErrorState message={describeError(policy.error)} onRetry={() => policy.refetch()} />
      ) : policy.data && !policy.data.available ? (
        <PolicyUnavailableNotice />
      ) : policy.data && (address || isViewer) ? (
        <AgentManager
          agents={policy.data.data.agents}
          readOnly={isViewer}
          saving={mutation.isPending}
          error={errorMessage}
          onAdd={async (agent) => {
            if (!address) return
            await mutation.mutateAsync(() => buildAddAgentTx({ agent, owner_public_key: address }))
          }}
          onRemove={async (agent) => {
            if (!address) return
            await mutation.mutateAsync(() => buildRemoveAgentTx({ agent, owner_public_key: address }))
          }}
        />
      ) : null}
    </div>
  )
}
