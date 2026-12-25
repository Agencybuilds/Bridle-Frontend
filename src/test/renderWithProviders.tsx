import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import { WalletContext, type WalletContextValue } from '../context/walletState'

export const TEST_OWNER = 'GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGZ'
export const TESTNET_PASSPHRASE = 'Test SDF Network ; September 2015'

export function connectedWallet(overrides: Partial<WalletContextValue> = {}): WalletContextValue {
  return {
    status: 'connected',
    isViewer: false,
    address: TEST_OWNER,
    network: 'TESTNET',
    networkPassphrase: TESTNET_PASSPHRASE,
    error: null,
    locked: false,
    notice: null,
    dismissNotice: vi.fn(),
    connect: vi.fn().mockResolvedValue(undefined),
    enterViewerMode: vi.fn(),
    disconnect: vi.fn(),
    ...overrides,
  }
}

export function viewerWallet(overrides: Partial<WalletContextValue> = {}): WalletContextValue {
  return connectedWallet({
    status: 'viewer',
    isViewer: true,
    address: null,
    network: null,
    networkPassphrase: null,
    ...overrides,
  })
}

/** Renders with a fresh React Query client (no retries), a memory router, and a fixed wallet state — no Freighter involved. */
export function renderWithProviders(ui: ReactElement, { wallet = connectedWallet(), route = '/' }: { wallet?: WalletContextValue; route?: string } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <WalletContext.Provider value={wallet}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </WalletContext.Provider>
    </QueryClientProvider>,
  )
  return { ...result, queryClient, wallet }
}
