import { useWallet } from '../../context/walletState'
import { DEMO_MODE } from '../../demo/demoMode'
import { NetworkChip } from '../layout/NetworkChip'

export function ConnectWallet() {
  const { status, error, connect, enterViewerMode } = useWallet()

  return (
    <div className="mx-auto mt-24 max-w-sm text-center">
      <h1 className="text-xl font-semibold text-ink">Bridle</h1>
      <p className="mt-2">
        <NetworkChip />
      </p>
      <p className="mt-2 text-sm text-ink-muted">
        Parental controls for your AI agent's wallet. Connect your Stellar wallet to set up or manage its spending
        guardrails.
      </p>
      {DEMO_MODE && (
        <p className="mt-3 text-sm text-ink-muted">
          This is a demo with sample data. Continuing uses a made-up address; Freighter is not used.
        </p>
      )}

      {status === 'not-installed' ? (
        <div className="mt-6 rounded-lg border border-warning bg-warning-soft p-4 text-sm">
          <p className="font-medium text-ink">Freighter isn't installed</p>
          <p className="mt-1 text-ink-muted">Bridle uses the Freighter wallet extension to sign policy changes with your own key.</p>
          <a
            href="https://www.freighter.app/"
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-block font-medium text-accent hover:text-accent-hover"
          >
            Install Freighter →
          </a>
        </div>
      ) : (
        <button
          type="button"
          onClick={connect}
          disabled={status === 'connecting'}
          className="mt-6 w-full rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-60"
        >
          {status === 'connecting' ? 'Connecting…' : DEMO_MODE ? 'Open demo dashboard' : 'Connect Freighter'}
        </button>
      )}
      <button
        type="button"
        onClick={enterViewerMode}
        className="mt-3 w-full rounded-md border border-border bg-paper px-4 py-2 text-sm font-medium text-ink hover:bg-paper-muted"
      >
        {DEMO_MODE ? 'Open read-only demo view' : 'View read-only (no wallet)'}
      </button>
      <p className="mt-2 text-xs text-ink-muted">
        For accountants and auditors — inspect spend, history, and policy without connecting a wallet.
      </p>
      {error && <p className="mt-3 text-sm text-blocked">{error}</p>}
    </div>
  )
}
