import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from './ErrorBoundary'

const SECRET = 'Cannot read properties of undefined (reading secretField)'
const ID = /^BR-[0-9A-F]{4}-[0-9A-F]{4}$/

let broken = true
function Fragile() {
  if (broken) throw new Error(SECRET)
  return <p>All good</p>
}

let consoleError: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  broken = true
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
})

const shownId = () => screen.getByText(ID).textContent

describe('ErrorBoundary', () => {
  it('renders its children when nothing is wrong', () => {
    broken = false
    render(<ErrorBoundary scope="page"><Fragile /></ErrorBoundary>)
    expect(screen.getByText('All good')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('announces a friendly message with no error text or stack trace', () => {
    const { container } = render(<ErrorBoundary scope="page"><Fragile /></ErrorBoundary>)
    expect(screen.getByRole('alert')).toHaveTextContent("This page couldn't be shown")
    expect(container.innerHTML).not.toContain('secretField')
    expect(container.innerHTML).not.toMatch(/Fragile|\bat .+:\d+/)
  })

  it('logs the error under the same ID the owner sees', () => {
    render(<ErrorBoundary scope="page"><Fragile /></ErrorBoundary>)
    expect(consoleError).toHaveBeenCalledWith(
      `[Bridle] Error ID ${shownId()}`,
      expect.objectContaining({ message: SECRET }),
      expect.stringContaining('Fragile'),
    )
  })

  it('recovers on retry, after running onRetry', async () => {
    const onRetry = vi.fn(() => {
      broken = false
    })
    render(<ErrorBoundary scope="page" onRetry={onRetry}><Fragile /></ErrorBoundary>)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
    expect(screen.getByText('All good')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows a new ID and keeps keyboard focus when the retry fails too', async () => {
    render(<ErrorBoundary scope="page"><Fragile /></ErrorBoundary>)
    const first = shownId()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(shownId()).not.toBe(first)
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('moves focus to the message only when the crash lost it', () => {
    const boundary = <ErrorBoundary scope="page"><Fragile /></ErrorBoundary>
    const { unmount } = render(boundary)
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
    unmount()

    broken = false
    const { rerender } = render(<><button>Nav</button>{boundary}</>)
    screen.getByRole('button', { name: 'Nav' }).focus()
    broken = true
    rerender(<><button>Nav</button><ErrorBoundary scope="page"><Fragile /></ErrorBoundary></>)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Nav' })).toHaveFocus()
  })

  it('copies the ID and says so', async () => {
    const user = userEvent.setup()
    render(<ErrorBoundary scope="app"><Fragile /></ErrorBoundary>)
    await user.click(screen.getByRole('button', { name: 'Copy error ID' }))
    expect(await navigator.clipboard.readText()).toBe(shownId())
    expect(screen.getByRole('status')).toHaveTextContent('Error ID copied.')
  })

  it('says how to copy by hand when the browser refuses', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    render(<ErrorBoundary scope="app"><Fragile /></ErrorBoundary>)
    await user.click(screen.getByRole('button', { name: 'Copy error ID' }))
    expect(screen.getByRole('status')).toHaveTextContent("Couldn't copy automatically")
  })
})
