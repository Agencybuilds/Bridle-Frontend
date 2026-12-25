import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { writePollingInterval } from '../lib/polling'
import { useSpendSummary } from './useSpendSummary'

const mockSummary = {
  period_start: '2026-01-01T00:00:00Z',
  period_end: '2026-01-02T00:00:00Z',
  token: 'native',
  total_spent: 10_000_000,
  cap: 100_000_000,
  remaining: 90_000_000,
}

vi.mock('../api/transactions', () => ({
  getSpendSummary: vi.fn(),
}))

import { getSpendSummary } from '../api/transactions'

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchIntervalInBackground: false,
        refetchOnWindowFocus: true,
      },
    },
  })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
}

describe('useSpendSummary polling and visibility', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(getSpendSummary).mockReset().mockResolvedValue(mockSummary)
    focusManager.setFocused(true)
  })

  afterEach(() => {
    vi.useRealTimers()
    focusManager.setFocused(undefined)
    localStorage.clear()
  })

  it('pauses polling when tab is hidden and resumes on focus', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    writePollingInterval(5_000)

    const { result } = renderHook(() => useSpendSummary(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(getSpendSummary).toHaveBeenCalledTimes(1)

    // Hide the tab: advancing past multiple intervals should not poll.
    act(() => {
      focusManager.setFocused(false)
    })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000)
    })
    expect(getSpendSummary).toHaveBeenCalledTimes(1)

    // Return focus: query refetches immediately and resumes interval polling.
    act(() => {
      focusManager.setFocused(true)
    })
    await waitFor(() => expect(getSpendSummary).toHaveBeenCalledTimes(2))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })
    await waitFor(() => expect(getSpendSummary).toHaveBeenCalledTimes(3))
  })

  it('does not poll when polling interval is paused (false)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    writePollingInterval(false)

    const { result } = renderHook(() => useSpendSummary(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(getSpendSummary).toHaveBeenCalledTimes(1)

    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000)
    })
    expect(getSpendSummary).toHaveBeenCalledTimes(1)
  })
})
