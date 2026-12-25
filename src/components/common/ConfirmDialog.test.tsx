import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog, type ConfirmSummary } from './ConfirmDialog'

function Harness({ busy = false, onConfirm = vi.fn() }: { busy?: boolean; onConfirm?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <ConfirmDialog
        open={open}
        title="Update daily cap?"
        description="This raises the limit."
        confirmLabel="Sign & save"
        busy={busy}
        onConfirm={onConfirm}
        onCancel={() => setOpen(false)}
      />
    </>
  )
}

describe('ConfirmDialog', () => {
  it('is named and described by its title and description', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = screen.getByRole('dialog', { name: 'Update daily cap?' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription('This raises the limit.')
  })

  it('focuses Cancel on open so Enter never signs by accident', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps Tab and Shift+Tab inside the dialog', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    const cancel = screen.getByRole('button', { name: 'Cancel' })
    const confirm = screen.getByRole('button', { name: 'Sign & save' })
    await user.tab()
    expect(confirm).toHaveFocus()
    await user.tab()
    expect(cancel).toHaveFocus()
    await user.tab({ shift: true })
    expect(confirm).toHaveFocus()
  })

  it('closes on Escape and returns focus to the opener', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Open' })
    await user.click(opener)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('ignores Escape while a signature is in flight', async () => {
    const user = userEvent.setup()
    function BusyHarness() {
      const [open, setOpen] = useState(true)
      return <ConfirmDialog open={open} title="Halt?" busy onConfirm={vi.fn()} onCancel={() => setOpen(false)} />
    }
    render(<BusyHarness />)
    await user.keyboard('{Escape}')
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})

const policyActionCases: Array<{ name: string; summary: ConfirmSummary; expected: string }> = [
  {
    name: 'daily cap raise',
    summary: { kind: 'daily-cap', direction: 'raise', from: '100', to: '1000', asset: 'USDC' },
    expected: 'Raise the daily cap from 100 to 1,000 USDC',
  },
  {
    name: 'daily cap lower',
    summary: { kind: 'daily-cap', direction: 'lower', from: '1000', to: '250', asset: 'USDC' },
    expected: 'Lower the daily cap from 1,000 to 250 USDC',
  },
  {
    name: 'per-call max',
    summary: { kind: 'per-call-max', from: '50', to: '75', asset: 'USDC' },
    expected: 'Change the per-call maximum from 50 to 75 USDC',
  },
  {
    name: 'allowlist add',
    summary: { kind: 'allowlist-add', address: 'GABC123' },
    expected: 'Add GABC123 to the allowlist',
  },
  {
    name: 'allowlist remove',
    summary: { kind: 'allowlist-remove', address: 'GABC123' },
    expected: 'Remove GABC123 from the allowlist',
  },
  {
    name: 'agent add',
    summary: { kind: 'agent-add', address: 'GDEF456' },
    expected: 'Add GDEF456 as an agent',
  },
  {
    name: 'agent remove',
    summary: { kind: 'agent-remove', address: 'GDEF456' },
    expected: 'Remove GDEF456 as an agent',
  },
  {
    name: 'kill switch',
    summary: { kind: 'kill-switch', engaged: true },
    expected: 'Engage the kill switch and halt all activity',
  },
  {
    name: 'ownership transfer',
    summary: { kind: 'ownership-transfer', from: 'GOLD789', to: 'GNEW000' },
    expected: 'Transfer ownership from GOLD789 to GNEW000',
  },
]

describe('ConfirmDialog human-readable summary', () => {
  it.each(policyActionCases)('describes $name in plain language', async ({ summary, expected }) => {
    const user = userEvent.setup()
    function SummaryHarness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <ConfirmDialog
            open={open}
            title="Confirm policy change?"
            description="Review the change before signing."
            summary={summary}
            confirmLabel="Sign & save"
            onConfirm={vi.fn()}
            onCancel={() => setOpen(false)}
          />
        </>
      )
    }
    render(<SummaryHarness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = screen.getByRole('dialog', { name: 'Confirm policy change?' })
    const summaryRegion = screen.getByRole('region', { name: /summary of changes/i })
    expect(dialog).toContainElement(summaryRegion)
    expect(summaryRegion).toHaveTextContent(expected)
  })

  it('exposes the summary to assistive technology via the dialog description', async () => {
    const user = userEvent.setup()
    function SummaryHarness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          <ConfirmDialog
            open={open}
            title="Confirm policy change?"
            description="Review the change before signing."
            summary={{ kind: 'daily-cap', direction: 'raise', from: '100', to: '1000', asset: 'USDC' }}
            confirmLabel="Sign & save"
            onConfirm={vi.fn()}
            onCancel={() => setOpen(false)}
          />
        </>
      )
    }
    render(<SummaryHarness />)
    await user.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = screen.getByRole('dialog', { name: 'Confirm policy change?' })
    expect(dialog).toHaveAccessibleDescription(/Raise the daily cap from 100 to 1,000 USDC/)
  })
})
