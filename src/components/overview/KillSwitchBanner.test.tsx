import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { policy } from '../../test/fixtures'
import { renderWithProviders } from '../../test/renderWithProviders'
import { KillSwitchBanner } from './KillSwitchBanner'

describe('KillSwitchBanner', () => {
  it('renders nothing when the kill switch is off', () => {
    const { container } = renderWithProviders(
      <KillSwitchBanner policy={{ available: true, data: policy({ kill_switch_active: false }) }} />,
    )
    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByText(/Emergency stop is ON/)).not.toBeInTheDocument()
  })

  it('shows the emergency stop banner when the kill switch is on', () => {
    renderWithProviders(
      <KillSwitchBanner policy={{ available: true, data: policy({ kill_switch_active: true }) }} />,
    )
    expect(screen.getByText('Emergency stop is ON — no payments can go through')).toBeInTheDocument()
    expect(
      screen.getByText("Turn it back off from the Policy page when you're ready to resume spending."),
    ).toBeInTheDocument()
  })

  it('shows the policy-unavailable notice instead of guessing when policy state is unavailable', () => {
    renderWithProviders(<KillSwitchBanner policy={{ available: false }} />)
    expect(screen.getByText("Can't confirm current policy details")).toBeInTheDocument()
    expect(screen.getByText(/can't report the current limits, allowlist, agents or emergency-stop state/)).toBeInTheDocument()
    expect(screen.queryByText(/Emergency stop is ON/)).not.toBeInTheDocument()
  })
})
