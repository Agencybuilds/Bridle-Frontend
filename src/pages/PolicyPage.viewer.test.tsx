import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { policy } from '../test/fixtures'
import { renderWithProviders, viewerWallet } from '../test/renderWithProviders'
import { PolicyPage } from './PolicyPage'

vi.mock('../api/policy', () => ({
  getPolicyState: vi.fn(),
  buildSetDailyCapTx: vi.fn(),
  buildSetPerCallMaxTx: vi.fn(),
  buildAddAllowlistEntryTx: vi.fn(),
  buildRemoveAllowlistEntryTx: vi.fn(),
  buildKillSwitchTx: vi.fn(),
}))

import { getPolicyState } from '../api/policy'

describe('PolicyPage in read-only viewer mode', () => {
  beforeEach(() => {
    vi.mocked(getPolicyState).mockReset().mockResolvedValue({ available: true, data: policy() })
  })

  it('shows policy details and hides all edit and signing controls', async () => {
    renderWithProviders(<PolicyPage />, { wallet: viewerWallet(), route: '/policy' })

    expect(await screen.findByRole('note')).toHaveTextContent(/read-only view/i)
    expect(screen.getByText(/100 XLM/)).toBeInTheDocument()
    expect(screen.getByText(/25 XLM/)).toBeInTheDocument()
    expect(screen.getByText('api')).toBeInTheDocument()

    // No inputs or write/signing buttons should be rendered.
    expect(screen.queryAllByRole('textbox')).toHaveLength(0)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
