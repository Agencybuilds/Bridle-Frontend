import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { json, mockBackend } from './test/mockFetch'
import { summary, tx } from './test/fixtures'
import { TEST_OWNER, TESTNET_PASSPHRASE } from './test/renderWithProviders'

const crash = vi.hoisted(() => ({ shell: false }))
vi.mock('./components/layout/WalletNotices', () => ({
  WalletNotices: () => {
    if (crash.shell) throw new Error('shell crashed')
    return null
  },
}))

let malformed: boolean
beforeEach(() => {
  crash.shell = false
  malformed = false
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('__BRIDLE_TEST_WALLET__', { address: TEST_OWNER, network: 'TESTNET', networkPassphrase: TESTNET_PASSPHRASE })
  mockBackend({
    '/transactions/summary': () => json(summary()),
    '/transactions/stats': () => json({ by_destination: [], over_time: [] }),
    // `items: [null]` is a real way to crash a page: the table reads fields off each row.
    '/transactions': () => json({ items: malformed ? [null] : [tx()], total: 1, limit: 20, offset: 0 }),
  })
})
afterEach(() => window.history.replaceState(null, '', '/'))

async function connect() {
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: 'Connect Freighter' }))
  return user
}

it('contains a crashed page: the nav works, and retry fetches fresh data', async () => {
  const user = await connect()
  await screen.findByRole('heading', { name: "Today's spending" })

  malformed = true
  await user.click(screen.getByRole('link', { name: 'Transactions' }))
  expect(await screen.findByRole('heading', { name: "This page couldn't be shown" })).toBeInTheDocument()

  await user.click(screen.getByRole('link', { name: 'Settings' }))
  expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  expect(screen.queryByText("This page couldn't be shown")).not.toBeInTheDocument()

  await user.click(screen.getByRole('link', { name: 'Transactions' }))
  await screen.findByRole('heading', { name: "This page couldn't be shown" })
  malformed = false
  await user.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('1–1 of 1')).toBeInTheDocument()
})

it('catches a crash outside any page and recovers on retry', async () => {
  crash.shell = true
  const user = await connect()
  expect(await screen.findByRole('heading', { name: 'Bridle ran into a problem' })).toBeInTheDocument()
  expect(screen.getByRole('main')).toBeInTheDocument()

  crash.shell = false
  await user.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByRole('button', { name: 'Connect Freighter' })).toBeInTheDocument()
})
