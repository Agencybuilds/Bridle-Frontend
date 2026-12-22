import { Networks } from '@stellar/stellar-sdk'
import { describe, expect, it } from 'vitest'
import { assertSigningNetwork, EXPECTED_NETWORK_NAME, isExpectedNetwork, NetworkMismatchError, networkMismatchMessage, networkName } from './network'

describe('networkName', () => {
  it('names the well-known networks from their passphrases', () => {
    expect(networkName(Networks.PUBLIC)).toBe('MAINNET')
    expect(networkName(Networks.TESTNET)).toBe('TESTNET')
    expect(networkName(Networks.FUTURENET)).toBe('FUTURENET')
  })

  it('never guesses for anything else', () => {
    expect(networkName('My private net ; 2026')).toBe('CUSTOM NETWORK')
    expect(networkName('')).toBe('CUSTOM NETWORK')
    expect(networkName(null)).toBe('CUSTOM NETWORK')
    expect(networkName(undefined)).toBe('CUSTOM NETWORK')
    expect(networkName(Networks.TESTNET.toLowerCase())).toBe('CUSTOM NETWORK')
  })
})

describe('configured network (defaults to testnet)', () => {
  it('is testnet in tests and .env.example', () => {
    expect(EXPECTED_NETWORK_NAME).toBe('TESTNET')
    expect(isExpectedNetwork(Networks.TESTNET)).toBe(true)
    expect(isExpectedNetwork(Networks.PUBLIC)).toBe(false)
    expect(isExpectedNetwork(Networks.FUTURENET)).toBe(false)
    expect(isExpectedNetwork('My private net ; 2026')).toBe(false)
    expect(isExpectedNetwork('')).toBe(false)
    expect(isExpectedNetwork(null)).toBe(false)
    expect(isExpectedNetwork(undefined)).toBe(false)
    expect(isExpectedNetwork(`${Networks.TESTNET} `)).toBe(false)
    expect(isExpectedNetwork(Networks.TESTNET.toLowerCase())).toBe(false)
  })
})

describe('networkMismatchMessage', () => {
  it('names both networks, says nothing was signed, and gives the next step', () => {
    expect(networkMismatchMessage(Networks.PUBLIC)).toBe(
      'Freighter is set to MAINNET, but this dashboard is set up for TESTNET. Nothing was signed. Switch Freighter to TESTNET, then try again.',
    )
    expect(networkMismatchMessage(Networks.FUTURENET)).toBe(
      'Freighter is set to FUTURENET, but this dashboard is set up for TESTNET. Nothing was signed. Switch Freighter to TESTNET, then try again.',
    )
    expect(networkMismatchMessage('My private net ; 2026')).toBe(
      'Freighter is set to CUSTOM NETWORK, but this dashboard is set up for TESTNET. Nothing was signed. Switch Freighter to TESTNET, then try again.',
    )
    expect(networkMismatchMessage(null)).toBe(
      'Freighter is set to CUSTOM NETWORK, but this dashboard is set up for TESTNET. Nothing was signed. Switch Freighter to TESTNET, then try again.',
    )
  })

  it('uses "a different network" when the resolved name matches the expected network name', () => {
    expect(networkMismatchMessage(Networks.TESTNET)).toBe(
      'Freighter is set to a different network, but this dashboard is set up for TESTNET. Nothing was signed. Switch Freighter to TESTNET, then try again.',
    )
  })
})

describe('assertSigningNetwork', () => {
  it('passes when wallet and envelope are both on the configured network', () => {
    expect(() => assertSigningNetwork({ walletPassphrase: Networks.TESTNET, envelopePassphrase: Networks.TESTNET })).not.toThrow()
  })

  it.each([
    ['MAINNET', Networks.PUBLIC, 'MAINNET'],
    ['FUTURENET', Networks.FUTURENET, 'FUTURENET'],
    ['custom network', 'My private net ; 2026', 'CUSTOM NETWORK'],
    ['empty passphrase', '', 'CUSTOM NETWORK'],
    ['null passphrase', null, 'CUSTOM NETWORK'],
    ['undefined passphrase', undefined, 'CUSTOM NETWORK'],
    ['trailing whitespace passphrase', `${Networks.TESTNET} `, 'CUSTOM NETWORK'],
    ['lowercase passphrase', Networks.TESTNET.toLowerCase(), 'CUSTOM NETWORK'],
  ])('blocks when the wallet is on %s and shows a clear message', (_label, walletPassphrase, expectedLabel) => {
    let caught: unknown
    try {
      assertSigningNetwork({ walletPassphrase, envelopePassphrase: Networks.TESTNET })
    } catch (err) {
      caught = err
    }
    expect(caught).toBeInstanceOf(NetworkMismatchError)
    expect((caught as NetworkMismatchError).name).toBe('NetworkMismatchError')
    expect((caught as NetworkMismatchError).message).toBe(
      `Freighter is set to ${expectedLabel}, but this dashboard is set up for TESTNET. Nothing was signed. Switch Freighter to TESTNET, then try again.`,
    )
  })

  it.each([
    ['MAINNET', Networks.PUBLIC, 'MAINNET'],
    ['FUTURENET', Networks.FUTURENET, 'FUTURENET'],
    ['custom network', 'My private net ; 2026', 'CUSTOM NETWORK'],
    ['empty passphrase', '', 'CUSTOM NETWORK'],
    ['trailing whitespace passphrase', `${Networks.TESTNET} `, 'CUSTOM NETWORK'],
  ])('blocks when the backend built the transaction for %s', (_label, envelopePassphrase, expectedLabel) => {
    let caught: unknown
    try {
      assertSigningNetwork({ walletPassphrase: Networks.TESTNET, envelopePassphrase })
    } catch (err) {
      caught = err
    }
    expect(caught).toBeInstanceOf(NetworkMismatchError)
    expect((caught as NetworkMismatchError).message).toBe(
      `Freighter is set to ${expectedLabel}, but this dashboard is set up for TESTNET. Nothing was signed. Switch Freighter to TESTNET, then try again.`,
    )
  })

  it('blocks when both wallet and envelope are on the same wrong network', () => {
    expect(() => assertSigningNetwork({ walletPassphrase: Networks.PUBLIC, envelopePassphrase: Networks.PUBLIC })).toThrow(NetworkMismatchError)
    expect(() => assertSigningNetwork({ walletPassphrase: Networks.FUTURENET, envelopePassphrase: Networks.PUBLIC })).toThrow(
      'Freighter is set to FUTURENET, but this dashboard is set up for TESTNET. Nothing was signed. Switch Freighter to TESTNET, then try again.',
    )
  })
})
