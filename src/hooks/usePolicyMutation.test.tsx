import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { WalletContext, type WalletContextValue } from '../context/walletState'
import * as policyTx from '../lib/policyTx'
import * as usePolicy from './usePolicy'
import { useSignAndSubmitPolicyTx } from './usePolicyMutation'

function makeWallet(overrides: Partial<WalletContextValue> = {}): WalletContextValue {
  return {
    status: 'connected',
    address: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
    network: 'TESTNET',
    networkPassphrase: 'Test SDF Network ; September 2015',
    error: null,
    locked: false,
    notice: null,
    dismissNotice: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    ...overrides,
  }
}

function TestHarness({
  build = async () => ({
    xdr: 'AAAA',
    network_passphrase: 'Test SDF Network ; September 2015',
    description: 'Test policy change',
  }),
}: {
  build?: () => Promise<{ xdr: string; network_passphrase: string; description: string }>
}) {
  const mutation = useSignAndSubmitPolicyTx()
  return (
    <div>
      <button
        type="button"
        disabled={mutation.isPending}
        onClick={() => mutation.mutate(build)}
      >
        Submit
      </button>
      {mutation.isError && <p role="alert">{mutation.error.message}</p>}
      {mutation.isSuccess && <p>Success: {mutation.data.hash}</p>}
    </div>
  )
}

function renderWithProviders(
  ui: React.ReactElement,
  {
    wallet = makeWallet(),
    queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } }),
  }: { wallet?: WalletContextValue; queryClient?: QueryClient } = {},
) {
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <WalletContext.Provider value={wallet}>{ui}</WalletContext.Provider>
      </QueryClientProvider>,
    ),
  }
}

describe('useSignAndSubmitPolicyTx', () => {
  it('refreshes the policy after a successful sign-and-submit', async () => {
    const signSpy = vi
      .spyOn(policyTx, 'signAndSubmitPolicyTx')
      .mockResolvedValueOnce({ hash: 'tx-hash-123' })
    const refreshSpy = vi
      .spyOn(usePolicy, 'refreshPolicyAfterWrite')
      .mockResolvedValueOnce(undefined)

    const { queryClient } = renderWithProviders(<TestHarness />)

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    await screen.findByText('Success: tx-hash-123')
    expect(signSpy).toHaveBeenCalledTimes(1)
    expect(refreshSpy).toHaveBeenCalledTimes(1)
    expect(refreshSpy).toHaveBeenCalledWith(queryClient)

    signSpy.mockRestore()
    refreshSpy.mockRestore()
  })

  it('surfaces the error message to the user and does not refresh policy on failure', async () => {
    const signSpy = vi
      .spyOn(policyTx, 'signAndSubmitPolicyTx')
      .mockRejectedValueOnce(new Error('Freighter declined the signature'))
    const refreshSpy = vi
      .spyOn(usePolicy, 'refreshPolicyAfterWrite')
      .mockResolvedValue(undefined)

    renderWithProviders(<TestHarness />)

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('Freighter declined the signature')
    expect(refreshSpy).not.toHaveBeenCalled()

    signSpy.mockRestore()
    refreshSpy.mockRestore()
  })

  it('surfaces an error when the wallet is not connected', async () => {
    const signSpy = vi.spyOn(policyTx, 'signAndSubmitPolicyTx')
    renderWithProviders(<TestHarness />, {
      wallet: makeWallet({ status: 'disconnected', address: null, networkPassphrase: null }),
    })

    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('Connect your wallet before changing policy.')
    expect(signSpy).not.toHaveBeenCalled()

    signSpy.mockRestore()
  })

  it('prevents double submit while a mutation is in flight', async () => {
    let resolveTx!: (value: { hash: string }) => void
    const pendingTx = new Promise<{ hash: string }>((resolve) => {
      resolveTx = resolve
    })
    const signSpy = vi
      .spyOn(policyTx, 'signAndSubmitPolicyTx')
      .mockReturnValueOnce(pendingTx)
    const refreshSpy = vi
      .spyOn(usePolicy, 'refreshPolicyAfterWrite')
      .mockResolvedValue(undefined)

    renderWithProviders(<TestHarness />)

    const button = screen.getByRole('button', { name: 'Submit' }) as HTMLButtonElement
    fireEvent.click(button)

    await waitFor(() => {
      expect(button.disabled).toBe(true)
    })

    fireEvent.click(button)
    expect(signSpy).toHaveBeenCalledTimes(1)

    resolveTx({ hash: 'tx-hash-456' })
    await screen.findByText('Success: tx-hash-456')

    signSpy.mockRestore()
    refreshSpy.mockRestore()
  })
})
