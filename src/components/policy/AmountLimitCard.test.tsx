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

  it('does not warn when the new cap is exactly 10x the current cap', async () => {
    const user = userEvent.setup()
    render(
      <AmountLimitCard title="Daily cap" helpText="help" currentSmallestUnit="1000000" token="native" onSave={vi.fn()} saving={false} saveError={null} />,
    )

    const input = screen.getByLabelText('Daily cap')
    await user.clear(input)
    await user.type(input, '1')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.queryByText(/more than 10x/i)).not.toBeInTheDocument()
    expect(dialog.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Sign & save' })).toBeEnabled()
  })

  it('does not warn when the new cap is below 10x the current cap', async () => {
    const user = userEvent.setup()
    render(
      <AmountLimitCard title="Daily cap" helpText="help" currentSmallestUnit="1000000" token="native" onSave={vi.fn()} saving={false} saveError={null} />,
    )

    const input = screen.getByLabelText('Daily cap')
    await user.clear(input)
    await user.type(input, '0.5')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.queryByText(/more than 10x/i)).not.toBeInTheDocument()
    expect(dialog.queryByRole('checkbox')).not.toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Sign & save' })).toBeEnabled()
  })

  it('warns when the new cap is more than 10x the current cap and requires acknowledgement', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(
      <AmountLimitCard title="Daily cap" helpText="help" currentSmallestUnit="1000000" token="native" onSave={onSave} saving={false} saveError={null} />,
    )

    const input = screen.getByLabelText('Daily cap')
    await user.clear(input)
    await user.type(input, '1.1')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText(/more than 10x/i)).toBeInTheDocument()

    const signButton = dialog.getByRole('button', { name: 'Sign & save' })
    expect(signButton).toBeDisabled()

    const checkbox = dialog.getByRole('checkbox')
    expect(checkbox).not.toBeChecked()
    await user.click(checkbox)
    expect(checkbox).toBeChecked()
    expect(signButton).toBeEnabled()

    await user.click(signButton)
    expect(onSave).toHaveBeenCalledWith('11000000')
  })

  it('lets the warning and acknowledgement be reached and toggled with the keyboard', async () => {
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
    const checkbox = dialog.getByRole('checkbox')
    expect(checkbox).toHaveAccessibleName(/more than 10x/i)

    checkbox.focus()
    expect(checkbox).toHaveFocus()
    await user.keyboard(' ')
    expect(checkbox).toBeChecked()

    const signButton = dialog.getByRole('button', { name: 'Sign & save' })
    expect(signButton).toBeEnabled()
    signButton.focus()
    expect(signButton).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(onSave).toHaveBeenCalledWith('50000000')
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
