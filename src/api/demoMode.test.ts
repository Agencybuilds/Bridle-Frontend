import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_WALLET } from '../demo/demoMode'
import { resetDemoState } from '../demo/mockBackend'
import {
  buildAcceptOwnershipTx,
  buildAddAgentTx,
  buildAddAllowlistEntryTx,
  buildKillSwitchTx,
  buildRemoveAgentTx,
  buildRemoveAllowlistEntryTx,
  buildSetDailyCapTx,
  buildSetPerCallMaxTx,
  buildTransferOwnershipTx,
  getPolicyState,
} from './policy'
import { collectTransactions, getSpendSummary, getStats, getTransaction, listTransactions } from './transactions'
import * as policyApi from './policy'
import * as transactionsApi from './transactions'

const EXTRA_AGENT = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF'
const EXTRA_DESTINATION = 'GCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCCC'

const endpoints: Array<[string, () => Promise<unknown>]> = [
  ['getPolicyState', () => getPolicyState({ fresh: true })],
  ['listTransactions', () => listTransactions({ limit: 1 })],
  ['getTransaction', () => getTransaction('demo-tx-001')],
  ['getSpendSummary', () => getSpendSummary()],
  ['getStats', () => getStats({ bucket: 'day' })],
  ['collectTransactions', () => collectTransactions({}, { maxRows: 1, pageSize: 1 })],
  ['buildSetDailyCapTx', () => buildSetDailyCapTx({ daily_cap: '1000000000', owner_public_key: DEMO_WALLET.address })],
  ['buildSetPerCallMaxTx', () => buildSetPerCallMaxTx({ per_call_max: '250000000', owner_public_key: DEMO_WALLET.address })],
  ['buildAddAllowlistEntryTx', () => buildAddAllowlistEntryTx({ destination: EXTRA_DESTINATION, category: 'test', owner_public_key: DEMO_WALLET.address })],
  ['buildRemoveAllowlistEntryTx', () => buildRemoveAllowlistEntryTx({ destination: EXTRA_DESTINATION, owner_public_key: DEMO_WALLET.address })],
  ['buildAddAgentTx', () => buildAddAgentTx({ agent: EXTRA_AGENT, owner_public_key: DEMO_WALLET.address })],
  ['buildRemoveAgentTx', () => buildRemoveAgentTx({ agent: EXTRA_AGENT, owner_public_key: DEMO_WALLET.address })],
  ['buildKillSwitchTx', () => buildKillSwitchTx({ active: true, owner_public_key: DEMO_WALLET.address })],
  ['buildTransferOwnershipTx', () => buildTransferOwnershipTx({ new_owner: EXTRA_AGENT, owner_public_key: DEMO_WALLET.address })],
  ['buildAcceptOwnershipTx', () => buildAcceptOwnershipTx({ pending_owner_public_key: DEMO_WALLET.address })],
]

async function runWithDemoLatency<T>(call: () => Promise<T>): Promise<T> {
  const result = call()
  await vi.runAllTimersAsync()
  return result
}

describe('API endpoints in demo mode', () => {
  const fetchSpy = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers()
    fetchSpy.mockClear()
    vi.stubGlobal('fetch', fetchSpy)
    resetDemoState(new Date('2026-12-21T12:00:00.000Z'))
  })

  it('covers every exported endpoint function', () => {
    const policyEndpoints = Object.entries(policyApi)
      .filter(([name, value]) => typeof value === 'function' && name !== 'MalformedPolicyError' && name !== 'parsePolicyJson')
      .map(([name]) => name)
    const transactionEndpoints = Object.entries(transactionsApi)
      .filter(([, value]) => typeof value === 'function')
      .map(([name]) => name)

    expect([...policyEndpoints, ...transactionEndpoints].sort()).toEqual(endpoints.map(([name]) => name).sort())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each(endpoints)('%s uses a demo response without network access', async (_name, call) => {
    if (_name === 'buildRemoveAgentTx') {
      await runWithDemoLatency(() => buildAddAgentTx({ agent: EXTRA_AGENT, owner_public_key: DEMO_WALLET.address }))
    }

    const result = await runWithDemoLatency(call)

    if (_name === 'getPolicyState') {
      expect(result).toMatchObject({ available: true })
    } else if (_name.startsWith('build')) {
      expect(result).toMatchObject({ xdr: 'DEMO-UNSIGNED-XDR' })
    } else {
      expect(result).toBeDefined()
    }
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
