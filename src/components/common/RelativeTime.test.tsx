import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RelativeTime } from './RelativeTime'

describe('RelativeTime', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders a machine-readable time element with relative text', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'))
    render(<RelativeTime iso="2026-12-01T11:55:00.000Z" />)

    const time = screen.getByText('5 minutes ago')
    expect(time.tagName).toBe('TIME')
    expect(time).toHaveAttribute('datetime', '2026-12-01T11:55:00.000Z')
  })

  it('updates the relative text as time passes', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'))
    render(<RelativeTime iso="2026-12-01T11:59:45.000Z" />)
    expect(screen.getByText('just now')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    expect(screen.getByText('1 minute ago')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    expect(screen.getByText('2 minutes ago')).toBeInTheDocument()
  })

  it('shows the full UTC timestamp on hover and focus', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T12:00:00.000Z'))
    const { container } = render(<RelativeTime iso="2026-12-01T10:00:00.000Z" />)
    const time = screen.getByText('2 hours ago')
    const wrapper = container.firstElementChild!

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    fireEvent.mouseEnter(wrapper)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Dec 1, 2026/)
    expect(screen.getByRole('tooltip')).toHaveTextContent(/10:00:00 UTC/)

    fireEvent.mouseLeave(wrapper)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    act(() => {
      time.focus()
    })
    expect(screen.getByRole('tooltip')).toHaveTextContent(/10:00:00 UTC/)
    expect(time).toHaveAttribute('aria-describedby', screen.getByRole('tooltip').id)

    act(() => {
      time.blur()
    })
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})
