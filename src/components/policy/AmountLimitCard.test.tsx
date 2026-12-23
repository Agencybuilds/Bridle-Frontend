import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AmountLimitCard } from './AmountLimitCard'

describe('AmountLimitCard', () => {
  it('disables Save until the amount actually changes to something valid', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <AmountLimitCard
        title="Daily cap"
        helpText="help"
        currentSmallestUnit="1000000"
        token="native"
        onSave={onSave}
        saving={false}
        saveError={null}
      />,
    )

    const input = screen.getByLabelText('Daily cap')
    const saveButton = screen.getByRole('button', { name: 'Save' })
    expect(saveButton).toBeDisabled()

    // Unchanged value (same as current, just reformatted) should stay disabled.
    await user.clear(input)
    await user.type(input, '0.1')
    expect(saveButton).toBeDisabled()
  })

  it('rejects non-positive or non-numeric input with a validation message', async () => {
    const user = userEvent.setup()
    render(
      <AmountLimitCard title="Daily cap" helpText="help" currentSmallestUnit="1000000" token="native" onSave={vi.fn()} saving={false} saveError={null} />,
    )

    const input = screen.getByLabelText('Daily cap')
    await user.clear(input)
    await user.type(input, '-5')
    expect(screen.getByText('Enter a positive number.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('shows an old -> new diff and calls onSave with the smallest-unit amount on confirm', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <AmountLimitCard title="Daily cap" helpText="help" currentSmallestUnit="1000000" token="native" onSave={onSave} saving={false} saveError={null} />,
    )

    const input = screen.getByLabelText('Daily cap')
    await user.clear(input)
    await user.type(input, '5')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText(/0\.1 XLM/)).toBeInTheDocument()
    expect(dialog.getByText(/5 XLM/)).toBeInTheDocument()

    await user.click(dialog.getByRole('button', { name: 'Sign & save' }))
    expect(onSave).toHaveBeenCalledWith('50000000')
  })

  it('exposes a keyboard-reachable midnight 2x info tooltip with a docs link', async () => {
    const user = userEvent.setup()
    render(
      <AmountLimitCard title="Daily cap" helpText="help" currentSmallestUnit="1000000" token="native" onSave={vi.fn()} saving={false} saveError={null} />,
    )

    const trigger = screen.getByRole('button', { name: /midnight/i })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    // Reachable and toggleable via keyboard.
    trigger.focus()
    expect(trigger).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const tooltip = screen.getByRole('tooltip')
    expect(tooltip).toHaveTextContent(/twice/i)
    expect(tooltip).toHaveTextContent(/midnight UTC/i)

    const docsLink = within(tooltip).getByRole('link', { name: /docs/i })
    expect(docsLink).toHaveAttribute('href')
    expect(docsLink.getAttribute('href')).toMatch(/^https?:\/\//)

    // Toggling again hides it.
    await user.keyboard('{Enter}')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('shows the midnight 2x tooltip on hover and hides it on unhover', async () => {
    const user = userEvent.setup()
    render(
      <AmountLimitCard title="Daily cap" helpText="help" currentSmallestUnit="1000000" token="native" onSave={vi.fn()} saving={false} saveError={null} />,
    )

    const trigger = screen.getByRole('button', { name: /midnight/i })
    await user.hover(trigger)
    expect(screen.getByRole('tooltip')).toBeInTheDocument()

    await user.unhover(trigger)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})

describe('AmountLimitCard with a token whose decimals are unverified', () => {
  const UNKNOWN = 'CAUNKNOWNTOKENAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'

  it('shows the raw current value with a badge and offers no way to edit or sign', () => {
    const onSave = vi.fn()
    render(<AmountLimitCard title="Daily cap" helpText="help" currentSmallestUnit="1000000" token={UNKNOWN} onSave={onSave} saving={false} saveError={null} />)

    expect(screen.getByText(/1000000 raw units of CAUN…AAAA/)).toBeInTheDocument()
    expect(screen.getByText('Unknown token, decimals unverified')).toBeInTheDocument()
    expect(screen.getByText('Editing is blocked for this token')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })
})
