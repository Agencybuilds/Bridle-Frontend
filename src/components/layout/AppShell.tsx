import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useWallet } from '../../context/walletState'
import { DEMO_MODE } from '../../demo/demoMode'
import { shortenAddress } from '../../lib/format'
import { ErrorBoundary } from '../common/ErrorBoundary'
import { AlertBanners } from './AlertBanners'
import { BackendStatusChip } from './BackendStatusChip'
import { NetworkChip } from './NetworkChip'
import { WalletNotices } from './WalletNotices'

const NAV_ITEMS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/transactions', label: 'Transactions', end: false },
  { to: '/policy', label: 'Policy', end: false },
  { to: '/settings', label: 'Settings', end: false },
]

export interface AppShellProps {
  contractId?: string | null
  contractVersion?: string | null
}

export function AppShell({ contractId, contractVersion }: AppShellProps = {}) {
  const { address, networkPassphrase, disconnect } = useWallet()
  const [copied, setCopied] = useState(false)

  const showContractInfo = !DEMO_MODE && Boolean(contractId)
  const showVersion = !DEMO_MODE && Boolean(contractVersion)

  async function handleCopy() {
    if (!contractId) return
    try {
      await navigator.clipboard.writeText(contractId)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-paper">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="text-base font-semibold text-ink">Bridle</span>
            <nav className="flex gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-accent-soft text-accent' : 'text-ink-muted hover:bg-paper-muted'}`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <BackendStatusChip />
            {address && (
              <>
                <NetworkChip walletPassphrase={networkPassphrase} />
                <span className="rounded-full bg-paper-muted px-2.5 py-1 font-mono text-xs text-ink-muted" title={address}>
                  {DEMO_MODE ? `Demo wallet ${shortenAddress(address)}` : shortenAddress(address)}
                </span>
                <button type="button" onClick={disconnect} className="text-sm font-medium text-ink-muted hover:text-ink">
                  Disconnect
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        {!isViewer && <WalletNotices />}
        <AlertBanners />
        {/* Keyed by path so navigating away from a crashed page clears the error.
            Retry refetches, or the cached data that crashed the page would crash it again. */}
        <ErrorBoundary key={pathname} scope="page" onRetry={() => void queryClient.resetQueries()}>
          <Outlet />
        </ErrorBoundary>
      </main>
      {(showContractInfo || showVersion) && (
        <footer className="border-t border-border bg-paper">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3 text-xs text-ink-muted">
            {showContractInfo && contractId && (
              <span className="flex items-center gap-2">
                <span>Contract</span>
                <span className="font-mono" title={contractId}>
                  {shortenAddress(contractId)}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  aria-label={copied ? 'Contract ID copied' : 'Copy contract ID'}
                  title={copied ? 'Copied' : 'Copy contract ID'}
                  className="rounded-md border border-border px-2 py-0.5 text-xs font-medium text-ink-muted hover:bg-paper-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <span role="status" aria-live="polite" className="sr-only">
                  {copied ? 'Contract ID copied to clipboard' : ''}
                </span>
              </span>
            )}
            {showVersion && contractVersion && (
              <span className="flex items-center gap-2">
                <span>Version</span>
                <span className="font-mono">{contractVersion}</span>
              </span>
            )}
          </div>
        </footer>
      )}
    </div>
  )
}
