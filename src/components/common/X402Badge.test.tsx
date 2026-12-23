import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { isX402Payment } from '../../lib/x402'
import { tx } from '../../test/fixtures'
import { renderWithProviders } from '../../test/renderWithProviders'
import { X402Badge } from './X402Badge'

const BADGE_LABEL = 'x402 · authorized, settled by the API'

describe('X402Badge', () => {
  it('renders the x402 label and explanatory tooltip', () => {
    renderWithProviders(<X402Badge />)

    const badge = screen.getByText(BADGE_LABEL)
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveAttribute(
      'title',
      "Paid to an x402 API. Bridle authorized and recorded the spend on-chain; the API's facilitator settled the transfer, so there is no payment hash here.",
    )
  })

  it('is shown only for approved x402 transactions', () => {
    const transactions = [
      tx({ id: 'tx-x402', status: 'approved', detail: 'x402:settled' }),
      tx({ id: 'tx-regular', status: 'approved', detail: null }),
      tx({ id: 'tx-other-detail', status: 'approved', detail: 'manual-transfer' }),
      tx({ id: 'tx-rejected-x402', status: 'rejected', detail: 'x402:rejected' }),
    ]

    renderWithProviders(
      <ul>
        {transactions.map((transaction) => (
          <li key={transaction.id} aria-label={transaction.id}>
            {isX402Payment(transaction) ? <X402Badge /> : null}
          </li>
        ))}
      </ul>,
    )

    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(4)

    expect(within(screen.getByRole('listitem', { name: 'tx-x402' })).getByText(BADGE_LABEL)).toBeInTheDocument()
    expect(within(screen.getByRole('listitem', { name: 'tx-regular' })).queryByText(BADGE_LABEL)).not.toBeInTheDocument()
    expect(within(screen.getByRole('listitem', { name: 'tx-other-detail' })).queryByText(BADGE_LABEL)).not.toBeInTheDocument()
    expect(within(screen.getByRole('listitem', { name: 'tx-rejected-x402' })).queryByText(BADGE_LABEL)).not.toBeInTheDocument()
  })

  it('is not rendered when there are no transactions', () => {
    const transactions: ReturnType<typeof tx>[] = []

    renderWithProviders(
      <ul>
        {transactions.map((transaction) => (
          <li key={transaction.id}>{isX402Payment(transaction) ? <X402Badge /> : null}</li>
        ))}
      </ul>,
    )

    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    expect(screen.queryByText(BADGE_LABEL)).not.toBeInTheDocument()
  })
})
