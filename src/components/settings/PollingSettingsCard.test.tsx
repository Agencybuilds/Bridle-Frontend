import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { readPollingInterval } from '../../lib/polling'
import { PollingSettingsCard } from './PollingSettingsCard'

describe('PollingSettingsCard', () => {
  afterEach(() => {
    localStorage.clear()
  })

  it('defaults to 5 seconds and updates the stored interval', async () => {
    const user = userEvent.setup()
    render(<PollingSettingsCard />)

    const select = screen.getByLabelText(/refresh spend and policy status/i) as HTMLSelectElement
    expect(select.value).toBe('5000')

    await user.selectOptions(select, '30000')
    expect(readPollingInterval()).toBe(30_000)

    await user.selectOptions(select, 'off')
    expect(readPollingInterval()).toBe(false)
  })
})
