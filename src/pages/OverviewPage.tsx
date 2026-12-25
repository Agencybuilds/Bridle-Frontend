import { Link } from 'react-router-dom'
import { AgentSpendCard } from '../components/overview/AgentSpendCard'
import { KillSwitchBanner } from '../components/overview/KillSwitchBanner'
import { LastRejectionCard } from '../components/overview/LastRejectionCard'
import { RecentActivityList } from '../components/overview/RecentActivityList'
import { SpendProgressCard } from '../components/overview/SpendProgressCard'
import { ErrorState } from '../components/common/ErrorState'
import { LoadingState } from '../components/common/LoadingState'
import { useOptionalWallet } from '../context/walletState'
import { useAgentSpendToday } from '../hooks/useAgentSpendToday'
import { useLastRejection } from '../hooks/useLastRejection'
import { usePolicyState } from '../hooks/usePolicy'
import { useSpendSummary } from '../hooks/useSpendSummary'
import { useRecentTransactions } from '../hooks/useTransactions'
import { spendByAgent } from '../lib/agentSpend'
import { describeError } from '../lib/userMessage'

export function OverviewPage() {
  const wallet = useOptionalWallet()
  const summary = useSpendSummary()
  const recent = useRecentTransactions()
  const lastRejection = useLastRejection()
  const policy = usePolicyState()
  const agentSpend = useAgentSpendToday()

  if (summary.isLoading) return <LoadingState label="Loading overview…" />
  if (summary.isError || !summary.data) {
    return <ErrorState message={describeError(summary.error)} onRetry={() => summary.refetch()} />
  }

  const looksUnconfigured = !wallet?.isViewer && policy.data?.available && policy.data.data.daily_cap === '0' && policy.data.data.allowlist.length === 0

  return (
    <div className="space-y-4">
      {policy.isError ? (
        <ErrorState message="Couldn't check the emergency-stop state." onRetry={() => policy.refetch()} />
      ) : (
        policy.data && <KillSwitchBanner policy={policy.data} />
      )}

      {looksUnconfigured && (
        <div className="rounded-lg border border-accent bg-accent-soft p-4 text-sm">
          <p className="font-medium text-ink">No spending policy set up yet</p>
          <p className="mt-1 text-ink-muted">Get your agent's guardrails running in under a minute.</p>
          <Link to="/onboarding" className="mt-2 inline-block font-medium text-accent hover:text-accent-hover">
            Set up policy →
          </Link>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <SpendProgressCard summary={summary.data} />
        {lastRejection.isLoading ? <LoadingState label="Checking for blocked payments…" /> : <LastRejectionCard transaction={lastRejection.data} />}
      </div>

      {policy.data?.available &&
        (agentSpend.isLoading ? (
          <LoadingState label="Adding up spend by agent…" />
        ) : agentSpend.isError ? (
          <ErrorState message={describeError(agentSpend.error)} onRetry={() => agentSpend.refetch()} />
        ) : (
          <AgentSpendCard
            rows={spendByAgent(agentSpend.transactions, policy.data.data.agents)}
            token={summary.data.token}
            cap={summary.data.cap}
            truncated={agentSpend.truncated}
            countedPayments={agentSpend.transactions.length}
            totalPayments={agentSpend.totalApprovedToday}
          />
        ))}

      {recent.isLoading ? (
        <LoadingState label="Loading recent activity…" />
      ) : recent.isError ? (
        <ErrorState message="Couldn't load recent activity." onRetry={() => recent.refetch()} />
      ) : (
        <RecentActivityList transactions={recent.data?.items ?? []} />
      )}
    </div>
  )
}
