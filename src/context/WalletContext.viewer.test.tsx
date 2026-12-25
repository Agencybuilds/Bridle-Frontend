import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConnectWallet } from '../components/onboarding/ConnectWallet'
import { WalletProvider } from './WalletContext'
import { useWallet } from './walletState'

vi.mock('../lib/freighter', () => ({
  getConnectedWallet: vi.fn(),
  connectWallet: vi.fn(),
  watchWallet: vi.fn(() => vi.fn()),
  FreighterNotInstalledError: class FreighterNotInstalledError extends Error {},
}))

import { connectWallet, getConnectedWallet, watchWallet } from '../lib/freighter'

function ViewerProbe() {
  const { status, isViewer, address, enterViewerMode } = useWallet()
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="is-viewer">{String(isViewer)}</span>
      <span data-testid="address">{address ?? 'none'}</span>
      <button type="button" onClick={enterViewerMode}>
        Enter viewer
      </button>
    </div>
  )
}

describe('WalletProvider read-only viewer mode', () => {
  beforeEach(() => {
    vi.mocked(getConnectedWallet).mockReset().mockResolvedValue(null)
    vi.mocked(connectWallet).mockReset()
    vi.mocked(watchWallet).mockReset().mockReturnValue(vi.fn())
  })

  afterEach(() => {
    window.history.replaceState({}, '', '/')
  })

  it('starts in viewer mode from ?view=readonly without requesting wallet access', () => {
    window.history.replaceState({}, '', '/?view=readonly')

    render(
      <WalletProvider>
        <ViewerProbe />
      </WalletProvider>,
    )

    expect(screen.getByTestId('status').textContent).toBe('viewer')
    expect(screen.getByTestId('is-viewer').textContent).toBe('true')
    expect(screen.getByTestId('address').textContent).toBe('none')
    expect(getConnectedWallet).not.toHaveBeenCalled()
    expect(connectWallet).not.toHaveBeenCalled()
    expect(watchWallet).not.toHaveBeenCalled()
  })

  it('enters viewer mode from ConnectWallet without calling connectWallet', async () => {
    const user = userEvent.setup()
    render(
      <WalletProvider>
        <ConnectWallet />
        <ViewerProbe />
      </WalletProvider>,
    )

    const viewerButton = await screen.findByRole('button', { name: /read-only/i })
    await user.click(viewerButton)

    expect(screen.getByTestId('status').textContent).toBe('viewer')
    expect(screen.getByTestId('is-viewer').textContent).toBe('true')
    expect(connectWallet).not.toHaveBeenCalled()
    expect(watchWallet).not.toHaveBeenCalled()
  })
})
