import Decimal from 'decimal.js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  formatMoney,
  isAmountAtMost,
  isValidAmountInput,
  spentFraction,
  toDisplayAmount,
  toRawUnits,
  toSmallestUnit,
  UnknownTokenDecimalsError,
} from './decimal'

describe('MONEY.md examples', () => {
  it('converts between XLM smallest units and display amounts', () => {
    expect(toDisplayAmount('1250000000', 'native')).toBe('125')
    expect(toSmallestUnit('12.5', 'native')).toBe('125000000')
    expect(formatMoney('1250000000', 'native')).toBe('125 XLM')
  })

  it('uses decimal strings to retain exact arithmetic and JSON integer digits', () => {
    expect(new Decimal('0.1').plus('0.2').toString()).toBe('0.3')
    expect(JSON.parse('{"amount":9007199254740993}').amount).toBe(9007199254740992)
    expect(new Decimal('9007199254740993').toString()).toBe('9007199254740993')
  })
})

describe('toDisplayAmount / toSmallestUnit (native XLM, 7 decimals)', () => {
  it('round-trips whole and fractional amounts exactly', () => {
    expect(toDisplayAmount('1250000000', 'native')).toBe('125')
    expect(toDisplayAmount('1000000', 'native')).toBe('0.1')
    expect(toSmallestUnit('125', 'native')).toBe('1250000000')
    expect(toSmallestUnit('0.1', 'native')).toBe('1000000')
  })

  it('never loses precision the way naive float division/multiplication would', () => {
    // 0.1 + 0.2 style traps: this amount is exactly representable in the
    // token's smallest unit and must come back exact, not 0.30000000000000004.
    expect(toSmallestUnit('0.3', 'native')).toBe('3000000')
    expect(toDisplayAmount('3000000', 'native')).toBe('0.3')
  })

  it('rejects amounts with more precision than the token supports', () => {
    expect(() => toSmallestUnit('0.12345678', 'native')).toThrow()
  })
})

describe('formatMoney', () => {
  it('always includes the token symbol', () => {
    expect(formatMoney('1250000000', 'native')).toBe('125 XLM')
  })
})

describe('isValidAmountInput', () => {
  it('accepts positive decimal strings', () => {
    expect(isValidAmountInput('10', 'native')).toBe(true)
    expect(isValidAmountInput('0.5', 'native')).toBe(true)
  })

  it('rejects zero, negative, empty, and non-numeric input', () => {
    expect(isValidAmountInput('0', 'native')).toBe(false)
    expect(isValidAmountInput('-5', 'native')).toBe(false)
    expect(isValidAmountInput('', 'native')).toBe(false)
    expect(isValidAmountInput('abc', 'native')).toBe(false)
  })

  it('rejects amounts finer than the token precision', () => {
    expect(isValidAmountInput('0.12345678', 'native')).toBe(false)
  })
})

describe('spentFraction', () => {
  it('computes a 0-1 fraction and clamps at the edges', () => {
    expect(spentFraction('50', '100')).toBe(0.5)
    expect(spentFraction('150', '100')).toBe(1)
    expect(spentFraction('-10', '100')).toBe(0)
  })

  it('returns 0 rather than dividing by zero when no cap is configured', () => {
    expect(spentFraction('10', '0')).toBe(0)
  })
})

describe('isAmountAtMost', () => {
  it('compares typed amounts exactly, not as floats', () => {
    expect(isAmountAtMost('5', '50')).toBe(true)
    expect(isAmountAtMost('50', '50')).toBe(true)
    expect(isAmountAtMost('50.0000001', '50')).toBe(false)
    // As floats these are equal (both 9007199254740992); as decimals they are not.
    expect(isAmountAtMost('9007199254740993', '9007199254740992')).toBe(false)
  })
})

describe('tokens with unverified decimals', () => {
  const UNKNOWN = 'CAUNKNOWNTOKENAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'

  it('displays raw integer units instead of scaling by a guessed number of decimals', () => {
    expect(toDisplayAmount('1250000000', UNKNOWN)).toBe('1250000000')
    expect(formatMoney('1250000000', UNKNOWN)).toBe('1250000000 raw units of CAUN…AAAA')
    expect(toRawUnits(1250000000)).toBe('1250000000')
  })

  it('refuses to convert a typed amount into chain units', () => {
    expect(() => toSmallestUnit('5', UNKNOWN)).toThrow(UnknownTokenDecimalsError)
    expect(isValidAmountInput('5', UNKNOWN)).toBe(false)
  })
})

describe('zero-decimal tokens', () => {
  const WHOLE = 'CAWHOLEUNITSTOKENAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  async function load() {
    vi.stubEnv('VITE_TOKEN_DECIMALS', `{"${WHOLE}":0}`)
    vi.resetModules()
    return import('./decimal')
  }

  it('round-trips whole amounts unchanged', async () => {
    const d = await load()
    expect(d.toDisplayAmount('42', WHOLE)).toBe('42')
    expect(d.toSmallestUnit('42', WHOLE)).toBe('42')
    expect(d.formatMoney('42', WHOLE)).toBe('42 CAWH…AAAA')
  })

  it('rejects any fractional amount', async () => {
    const d = await load()
    expect(() => d.toSmallestUnit('1.5', WHOLE)).toThrow(/only supports whole amounts/)
    expect(d.isValidAmountInput('1.5', WHOLE)).toBe(false)
    expect(d.isValidAmountInput('3', WHOLE)).toBe(true)
  })
})
