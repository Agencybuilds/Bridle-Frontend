import { Networks } from '@stellar/stellar-sdk'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildAddAgentTx,
  buildAddAllowlistEntryTx,
  buildKillSwitchTx,
  buildRemoveAgentTx,
  buildRemoveAllowlistEntryTx,
  buildSetDailyCapTx,
  buildSetPerCallMaxTx,
} from '../api/policy'
import type { UnsignedTransactionEnvelope } from '../api/types'
import { AGENT, DEST_A } from '../test/fixtures'
import { json, mockBackend } from '../test/mockFetch'
import { NetworkMismatchError } from './network'
import { signAndSubmitPolicyTx } from './policyTx'

const freighter = vi.hoisted(() => ({ readLiveWallet: vi.fn(), signXdr: vi.fn() }))
vi.mock('./freighter', async (importOriginal) => ({ ...(await importOriginal<typeof import('./freighter')>()), ...freighter }))
const submit = vi.hoisted(() => ({ submitSignedXdr: vi.fn() }))
vi.mock('./submitTx', () => submit)

const OWNER = 'GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGZ'
const wallet = { address: OWNER, networkPassphrase: Networks.TESTNET }
const envelope = (network_passphrase: string = Networks.TESTNET) => ({ xdr: 'UNSIGNED', network_passphrase, description: 'set_daily_cap' })

// The backend owns transaction construction; this sentinel envelope verifies
// the frontend sends the returned XDR unchanged through signing and submission.
const policyEnvelope: UnsignedTransactionEnvelope = {
  xdr: 'UNSIGNED',
  network_passphrase: Networks.TESTNET,
  description: 'policy_update',
}

describe('signAndSubmitPolicyTx', () => {
  beforeEach(() => {
    freighter.readLiveWallet.mockResolvedValue({ address: OWNER, networkPassphrase: Networks.TESTNET })
    freighter.signXdr.mockResolvedValue('SIGNED')
    submit.submitSignedXdr.mockResolvedValue({ hash: 'abc' })
  })

  it('builds, has the owner sign in Freighter, then submits', async () => {
    const build = vi.fn().mockResolvedValue(envelope())
    await expect(signAndSubmitPolicyTx(build, wallet)).resolves.toEqual({ hash: 'abc' })
    expect(freighter.signXdr).toHaveBeenCalledWith('UNSIGNED', { networkPassphrase: Networks.TESTNET, address: OWNER })
    expect(submit.submitSignedXdr).toHaveBeenCalledWith('SIGNED', Networks.TESTNET)
  })

  it.each([
    ['MAINNET', Networks.PUBLIC, 'MAINNET'],
    ['FUTURENET', Networks.FUTURENET, 'FUTURENET'],
    ['custom network', 'My private net ; 2026', 'CUSTOM NETWORK'],
    ['empty passphrase', '', 'CUSTOM NETWORK'],
  ])('refuses before building when the session wallet is on %s (no retry loops)', async (_label, networkPassphrase, expectedLabel) => {
    const build = vi.fn()
    const err = await signAndSubmitPolicyTx(build, { ...wallet, networkPassphrase }).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(NetworkMismatchError)
    expect((err as Error).message).toContain(`Freighter is set to ${expectedLabel}`)
    expect((err as Error).message).toContain('Nothing was signed.')
    expect(build).not.toHaveBeenCalled()
    expect(freighter.readLiveWallet).not.toHaveBeenCalled()
    expect(freighter.signXdr).not.toHaveBeenCalled()
    expect(submit.submitSignedXdr).not.toHaveBeenCalled()
  })

  it.each([
    ['MAINNET', Networks.PUBLIC, 'MAINNET'],
    ['FUTURENET', Networks.FUTURENET, 'FUTURENET'],
    ['custom network', 'My private net ; 2026', 'CUSTOM NETWORK'],
    ['empty passphrase', '', 'CUSTOM NETWORK'],
  ])('refuses to sign if Freighter switched to %s mid-session (no retry loops)', async (_label, networkPassphrase, expectedLabel) => {
    const build = vi.fn().mockResolvedValue(envelope())
    freighter.readLiveWallet.mockResolvedValue({ address: OWNER, networkPassphrase })
    const err = await signAndSubmitPolicyTx(build, wallet).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(NetworkMismatchError)
    expect((err as Error).message).toContain(`Freighter is set to ${expectedLabel}`)
    expect((err as Error).message).toContain('Nothing was signed.')
    expect(build).toHaveBeenCalledTimes(1)
    expect(freighter.readLiveWallet).toHaveBeenCalledTimes(1)
    expect(freighter.signXdr).not.toHaveBeenCalled()
    expect(submit.submitSignedXdr).not.toHaveBeenCalled()
  })

  it.each([
    ['MAINNET', Networks.PUBLIC, 'MAINNET'],
    ['FUTURENET', Networks.FUTURENET, 'FUTURENET'],
    ['custom network', 'My private net ; 2026', 'CUSTOM NETWORK'],
    ['empty passphrase', '', 'CUSTOM NETWORK'],
  ])('refuses to sign a transaction the backend built for %s (no retry loops)', async (_label, networkPassphrase, expectedLabel) => {
    const build = vi.fn().mockResolvedValue(envelope(networkPassphrase))
    const err = await signAndSubmitPolicyTx(build, wallet).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(NetworkMismatchError)
    expect((err as Error).message).toContain(`Freighter is set to ${expectedLabel}`)
    expect((err as Error).message).toContain('Nothing was signed.')
    expect(build).toHaveBeenCalledTimes(1)
    expect(freighter.readLiveWallet).toHaveBeenCalledTimes(1)
    expect(freighter.signXdr).not.toHaveBeenCalled()
    expect(submit.submitSignedXdr).not.toHaveBeenCalled()
  })

  it('refuses to sign when both live wallet and envelope are on the same wrong network', async () => {
    const build = vi.fn().mockResolvedValue(envelope(Networks.PUBLIC))
    freighter.readLiveWallet.mockResolvedValue({ address: OWNER, networkPassphrase: Networks.PUBLIC })
    await expect(signAndSubmitPolicyTx(build, wallet)).rejects.toBeInstanceOf(NetworkMismatchError)
    expect(build).toHaveBeenCalledTimes(1)
    expect(freighter.readLiveWallet).toHaveBeenCalledTimes(1)
    expect(freighter.signXdr).not.toHaveBeenCalled()
    expect(submit.submitSignedXdr).not.toHaveBeenCalled()
  })
})

describe('owner policy actions', () => {
  const cases = [
    {
      name: 'adds an agent',
      path: '/policy/agents/add',
      payload: { agent: AGENT, owner_public_key: OWNER },
      build: () => buildAddAgentTx({ agent: AGENT, owner_public_key: OWNER }),
    },
    {
      name: 'removes an agent',
      path: '/policy/agents/remove',
      payload: { agent: AGENT, owner_public_key: OWNER },
      build: () => buildRemoveAgentTx({ agent: AGENT, owner_public_key: OWNER }),
    },
    {
      name: 'adds an allowlist entry',
      path: '/policy/allowlist/add',
      payload: { destination: DEST_A, category: 'compute', owner_public_key: OWNER },
      build: () => buildAddAllowlistEntryTx({ destination: DEST_A, category: 'compute', owner_public_key: OWNER }),
    },
    {
      name: 'removes an allowlist entry',
      path: '/policy/allowlist/remove',
      payload: { destination: DEST_A, owner_public_key: OWNER },
      build: () => buildRemoveAllowlistEntryTx({ destination: DEST_A, owner_public_key: OWNER }),
    },
    {
      name: 'sets the daily cap in stroops',
      path: '/policy/daily-cap',
      payload: { daily_cap: '1250000000', owner_public_key: OWNER },
      build: () => buildSetDailyCapTx({ daily_cap: '1250000000', owner_public_key: OWNER }),
    },
    {
      name: 'sets the per-call maximum in stroops',
      path: '/policy/per-call-max',
      payload: { per_call_max: '50000000', owner_public_key: OWNER },
      build: () => buildSetPerCallMaxTx({ per_call_max: '50000000', owner_public_key: OWNER }),
    },
    {
      name: 'activates the kill switch',
      path: '/policy/kill-switch',
      payload: { active: true, owner_public_key: OWNER },
      build: () => buildKillSwitchTx({ active: true, owner_public_key: OWNER }),
    },
    {
      name: 'deactivates the kill switch',
      path: '/policy/kill-switch',
      payload: { active: false, owner_public_key: OWNER },
      build: () => buildKillSwitchTx({ active: false, owner_public_key: OWNER }),
    },
  ]

  it.each(cases)('$name sends the intended arguments and submits the owner-signed transaction', async ({ path, payload, build }) => {
    const fetch = mockBackend({
      [`POST ${path}`]: () => json(policyEnvelope),
    })

    await expect(signAndSubmitPolicyTx(build, wallet)).resolves.toEqual({ hash: 'abc' })

    expect(fetch).toHaveBeenCalledTimes(1)
    const [url, init] = fetch.mock.calls[0]
    expect(new URL(String(url)).pathname).toBe(path)
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual(payload)
    expect(freighter.signXdr).toHaveBeenCalledWith(policyEnvelope.xdr, {
      networkPassphrase: Networks.TESTNET,
      address: OWNER,
    })
    expect(submit.submitSignedXdr).toHaveBeenCalledWith('SIGNED', Networks.TESTNET)
  })
})

describe('signAndSubmitPolicyTx wallet state', () => {
  beforeEach(() => {
    freighter.signXdr.mockResolvedValue('SIGNED')
    submit.submitSignedXdr.mockResolvedValue({ hash: 'abc' })
  })

  it('refuses to sign while Freighter is locked', async () => {
    const { WalletLockedError } = await vi.importActual<typeof import('./freighter')>('./freighter')
    freighter.readLiveWallet.mockResolvedValue({ address: '', networkPassphrase: Networks.TESTNET })
    const err = await signAndSubmitPolicyTx(vi.fn().mockResolvedValue(envelope()), wallet).catch((e: unknown) => e)
    expect((err as Error).name).toBe(new WalletLockedError().name)
    expect(freighter.signXdr).not.toHaveBeenCalled()
  })

  it('refuses to sign if Freighter switched to another account mid-session', async () => {
    freighter.readLiveWallet.mockResolvedValue({ address: 'GBIKNGCKV37DYFTXGEPCNWEKBYH5ZWYA5K2WB62BJGR4M5YKSENNPUIX', networkPassphrase: Networks.TESTNET })
    const err = await signAndSubmitPolicyTx(vi.fn().mockResolvedValue(envelope()), wallet).catch((e: unknown) => e)
    expect((err as Error).name).toBe('AccountChangedError')
    expect(freighter.signXdr).not.toHaveBeenCalled()
  })
})
