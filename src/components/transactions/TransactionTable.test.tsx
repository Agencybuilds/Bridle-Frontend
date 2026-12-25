import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { tx } from '../../test/fixtures'
import { renderWithProviders } from '../../test/renderWithProviders'
import { TransactionTable } from './TransactionTable'

function buildTransactions(count: number) {
  return Array.from({ length: count }, (_, i) =>
    tx({
      id: `tx-${i + 1}`,
      amount: (i + 1) * 10_000_000,
      created_at: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
    }),
  )
}

describe('TransactionTable virtualization', () => {
  it('renders all rows without virtualization when count is 200 or fewer', () => {
    const items = buildTransactions(20)
    renderWithProviders(
      <TransactionTable page={{ items, total: 20, limit: 20, offset: 0 }} onPageChange={vi.fn()} />,
    )

    const table = screen.getByRole('table')
    expect(table).not.toHaveAttribute('aria-rowcount')
    // 1 header row + 20 data rows
    expect(screen.getAllByRole('row')).toHaveLength(21)
  })

  it('virtualizes tables over 200 rows while keeping ARIA row metadata and keyboard scrolling', () => {
    const total = 500
    const items = buildTransactions(total)
    renderWithProviders(
      <TransactionTable page={{ items, total, limit: total, offset: 0 }} onPageChange={vi.fn()} />,
    )

    const table = screen.getByRole('table')
    expect(table).toHaveAttribute('aria-rowcount', String(total + 1))

    // Only a windowed slice of rows is rendered in the DOM.
    const initialRows = screen.getAllByRole('row')
    expect(initialRows.length).toBeLessThan(40)
    expect(initialRows[0]).toHaveAttribute('aria-rowindex', '1')
    expect(initialRows[1]).toHaveAttribute('aria-rowindex', '2')

    // Keyboard End scrolls to the end of the list and updates aria-rowindex.
    const region = screen.getByRole('region', { name: /transactions table/i })
    fireEvent.keyDown(region, { key: 'End' })

    const endRows = screen.getAllByRole('row')
    const lastRow = endRows[endRows.length - 1]
    expect(lastRow).toHaveAttribute('aria-rowindex', String(total + 1))

    // Keyboard Home scrolls back to the top.
    fireEvent.keyDown(region, { key: 'Home' })
    const topRows = screen.getAllByRole('row')
    expect(topRows[1]).toHaveAttribute('aria-rowindex', '2')
  })
})
