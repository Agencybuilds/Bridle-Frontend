
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { AgentSpendCard } from './AgentSpendCard'
import { renderWithProviders } from '../../test/renderWithProviders'
import { AGENT } from '../../test/fixtures'

describe('AgentSpendCard', () => {
  const defaultProps = {
    rows: [],
    token: 'native',
    cap: '1000000000',
    truncated: false,
    countedPayments: 0,
    totalPayments: 0,
  }

  it('renders the card heading and shared daily cap', () => {
    renderWithProviders(<AgentSpendCard {...defaultProps} />)

    expect(
      screen.getByRole('heading', { name: 'Spent today, by agent' }),
    ).toBeInTheDocument()

    expect(screen.getByText(/All agents share one daily cap/)).toBeInTheDocument()
    expect(screen.getByText('100 XLM')).toBeInTheDocument()
  })

  it('shows an empty state when there are no agents', () => {
    renderWithProviders(<AgentSpendCard {...defaultProps} />)

    expect(screen.getByText('No agents registered.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('shows each agent spend figure and payment count', () => {
    renderWithProviders(
      <AgentSpendCard
        {...defaultProps}
        rows={[
          { agent: AGENT, total: '250000000', paymentCount: 2 },
          { agent: null, total: '125000000', paymentCount: 1 },
        ]}
      />,
    )

    const list = screen.getByRole('list')
    const items = within(list).getAllByRole('listitem')

    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('25 XLM')).toBeInTheDocument()
    expect(within(items[0]).getByText('2 payments')).toBeInTheDocument()

    expect(within(items[1]).getByText('1.25 XLM')).toBeInTheDocument()
    expect(within(items[1]).getByText('1 payment')).toBeInTheDocument()
    expect(within(items[1]).getByText('Not attributed to an agent')).toBeInTheDocument()
  })

  it('shows the correct percentage of the shared cap for each agent', () => {
    renderWithProviders(
      <AgentSpendCard
        {...defaultProps}
        rows={[
          { agent: AGENT, total: '250000000', paymentCount: 2 },
          { agent: null, total: '125000000', paymentCount: 1 },
        ]}
      />,
    )

    expect(screen.getByText('25% of cap')).toBeInTheDocument()
    expect(screen.getByText('13% of cap')).toBeInTheDocument()
  })

  it('does not show a percentage when the daily cap is zero', () => {
    renderWithProviders(
      <AgentSpendCard
        {...defaultProps}
        cap="0"
        rows={[{ agent: AGENT, total: '250000000', paymentCount: 1 }]}
      />,
    )

    expect(screen.queryByText(/of cap/)).not.toBeInTheDocument()
  })

  it('shows a note when the payment list is truncated', () => {
    renderWithProviders(
      <AgentSpendCard
        {...defaultProps}
        truncated
        countedPayments={200}
        totalPayments={250}
        rows={[{ agent: AGENT, total: '250000000', paymentCount: 2 }]}
      />,
    )

    expect(screen.getByRole('note')).toHaveTextContent(
      'Counted from the 200 most recent of 250 approved payments today',
    )
  })

  it('does not show the truncation note when all payments are counted', () => {
    renderWithProviders(
      <AgentSpendCard
        {...defaultProps}
        rows={[{ agent: AGENT, total: '250000000', paymentCount: 2 }]}
      />,
    )

    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })
})
