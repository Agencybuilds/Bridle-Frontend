import { describe, expect, it } from 'vitest'
import { looksLikeStellarAddress } from './stellarAddress'
import {
  ALLOWLIST_IMPORT_LIMIT,
  parseAllowlistCsv,
  validateAllowlistEntries,
} from './allowlistImport'

describe('looksLikeStellarAddress', () => {
  it('accepts a valid Ed25519 public key', () => {
    expect(looksLikeStellarAddress('GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGZ')).toBe(true)
  })

  it('rejects addresses with a bad checksum even if shaped correctly', () => {
    // Same as the valid key above with one character flipped near the end.
    expect(looksLikeStellarAddress('GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGA')).toBe(false)
  })

  it('rejects obviously wrong input', () => {
    expect(looksLikeStellarAddress('')).toBe(false)
    expect(looksLikeStellarAddress('not-an-address')).toBe(false)
    expect(looksLikeStellarAddress('SBQ7HUWEZ3XSGDPKHCFXUTQZKC3P5C6BTPVGZVAEIYGVFN4GVXQTRGCV')).toBe(false) // secret seed, not a public key
  })
})

const VALID_A = 'GA7QYNF7SOWQ3GLR2BGMZEHXAVIRZA4KVWLTJJFC7MGXUA74P7UJVSGZ'
const VALID_B = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7'
const VALID_C = 'GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGSNFHEYVXM3XOJMDS674JZ'

describe('parseAllowlistCsv', () => {
  it('parses valid rows and trims whitespace', () => {
    const csv = `address\n  ${VALID_A}  \n${VALID_B}\n`
    const result = parseAllowlistCsv(csv)
    expect(result.rows).toHaveLength(2)
    expect(result.rows[0].address).toBe(VALID_A)
    expect(result.rows[1].address).toBe(VALID_B)
    expect(result.invalidRows).toHaveLength(0)
  })

  it('lists invalid rows with their line numbers', () => {
    const csv = `address\n${VALID_A}\nnot-an-address\n${VALID_B}\n`
    const result = parseAllowlistCsv(csv)
    expect(result.rows).toHaveLength(2)
    expect(result.invalidRows).toHaveLength(1)
    expect(result.invalidRows[0].line).toBe(3)
    expect(result.invalidRows[0].value).toBe('not-an-address')
  })

  it('detects duplicate addresses', () => {
    const csv = `address\n${VALID_A}\n${VALID_A}\n${VALID_B}\n`
    const result = parseAllowlistCsv(csv)
    expect(result.rows).toHaveLength(2)
    expect(result.duplicateRows).toHaveLength(1)
    expect(result.duplicateRows[0].line).toBe(3)
    expect(result.duplicateRows[0].address).toBe(VALID_A)
  })

  it('enforces the 50-entry limit', () => {
    const lines = Array.from({ length: ALLOWLIST_IMPORT_LIMIT + 5 }, () => VALID_A)
    const csv = `address\n${lines.join('\n')}\n`
    const result = parseAllowlistCsv(csv)
    expect(result.limitExceeded).toBe(true)
    expect(result.rows.length).toBeLessThanOrEqual(ALLOWLIST_IMPORT_LIMIT)
  })

  it('does not flag the limit when exactly at the limit', () => {
    const lines = Array.from({ length: ALLOWLIST_IMPORT_LIMIT }, () => VALID_A)
    const csv = `address\n${lines.join('\n')}\n`
    const result = parseAllowlistCsv(csv)
    expect(result.limitExceeded).toBe(false)
    expect(result.rows).toHaveLength(1)
  })
})

describe('validateAllowlistEntries', () => {
  it('accepts valid addresses and trims them', () => {
    const result = validateAllowlistEntries([`  ${VALID_A}  `, VALID_B])
    expect(result.valid).toEqual([VALID_A, VALID_B])
    expect(result.invalid).toHaveLength(0)
  })

  it('reports invalid addresses', () => {
    const result = validateAllowlistEntries([VALID_A, 'bad', VALID_C])
    expect(result.valid).toEqual([VALID_A, VALID_C])
    expect(result.invalid).toEqual(['bad'])
  })

  it('removes duplicates while preserving order', () => {
    const result = validateAllowlistEntries([VALID_A, VALID_B, VALID_A, VALID_C])
    expect(result.valid).toEqual([VALID_A, VALID_B, VALID_C])
    expect(result.duplicates).toEqual([VALID_A])
  })

  it('enforces the 50-entry limit', () => {
    const entries = Array.from({ length: ALLOWLIST_IMPORT_LIMIT + 1 }, () => VALID_A)
    const result = validateAllowlistEntries(entries)
    expect(result.limitExceeded).toBe(true)
    expect(result.valid.length).toBeLessThanOrEqual(ALLOWLIST_IMPORT_LIMIT)
  })
})