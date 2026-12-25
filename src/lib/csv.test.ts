import { describe, expect, it } from 'vitest'
import { tx } from '../test/fixtures'
import {
  ALLOWLIST_CSV_COLUMNS,
  TRANSACTION_CSV_COLUMNS,
  csvCell,
  exportFilename,
  parseAllowlistCsv,
  toUtcIso,
  transactionsToCsv,
} from './csv'

const UNKNOWN_TOKEN = 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75'

function parseLine(line: string): string[] {
  // Enough of RFC 4180 for these tests: quoted cells with doubled quotes.
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      cells.push(cell)
      cell = ''
    } else cell += ch
  }
  cells.push(cell)
  return cells
}

describe('csvCell', () => {
  it('quotes cells with commas, quotes or line breaks', () => {
    expect(csvCell('plain')).toBe('plain')
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(csvCell('line\nbreak')).toBe('"line\nbreak"')
    expect(csvCell(null)).toBe('')
  })

  it('stops text from running as a spreadsheet formula', () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe(`"'=HYPERLINK(""http://x"")"`)
    expect(csvCell('+1')).toBe("'+1")
    expect(csvCell('-1')).toBe("'-1")
    expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)")
  })
})

describe('toUtcIso', () => {
  it('normalises to UTC and reads a zoneless timestamp as UTC, not local time', () => {
    expect(toUtcIso('2026-12-05T10:00:00+02:00')).toBe('2026-12-05T08:00:00.000Z')
    expect(toUtcIso('2026-12-05T10:00:00.123456')).toBe('2026-12-05T10:00:00.123Z')
    expect(toUtcIso('2026-12-05T10:00:00Z')).toBe('2026-12-05T10:00:00.000Z')
  })
})

describe('transactionsToCsv', () => {
  it('writes a header and one row per transaction with exact decimal amounts, UTC times, status and reason', () => {
    const csv = transactionsToCsv([
      tx({ id: 'a', amount: 125_000_000, created_at: '2026-12-01T10:00:00Z', payment_tx_hash: 'abc' }),
      tx({ id: 'b', amount: 1, status: 'rejected', rejection_reason: 'per_call_max_exceeded', detail: 'over, by "a lot"' }),
    ])
    expect(csv.endsWith('\r\n')).toBe(true)
    const lines = csv.trimEnd().split('\r\n')
    expect(lines).toHaveLength(3)
    expect(parseLine(lines[0])).toEqual([...TRANSACTION_CSV_COLUMNS])

    const row = (line: string) => Object.fromEntries(TRANSACTION_CSV_COLUMNS.map((col, i) => [col, parseLine(line)[i]]))
    expect(row(lines[1])).toMatchObject({
      created_at_utc: '2026-12-01T10:00:00.000Z',
      id: 'a',
      status: 'approved',
      amount: '12.5',
      token: 'native',
      amount_raw_units: '125000000',
      reason: '',
      payment_tx_hash: 'abc',
    })
    expect(row(lines[2])).toMatchObject({
      status: 'rejected',
      amount: '0.0000001',
      rejection_reason: 'per_call_max_exceeded',
      reason: 'This payment is larger than the per-transaction limit allows.',
      detail: 'over, by "a lot"',
    })
  })

  it('leaves the decimal amount empty for a token with unverified decimals, keeping the exact raw units', () => {
    const [, line] = transactionsToCsv([tx({ token: UNKNOWN_TOKEN, amount: 9007199254740991 })]).trimEnd().split('\r\n')
    const cells = parseLine(line)
    expect(cells[TRANSACTION_CSV_COLUMNS.indexOf('amount')]).toBe('')
    expect(cells[TRANSACTION_CSV_COLUMNS.indexOf('amount_raw_units')]).toBe('9007199254740991')
  })

  it('writes only a header when there is nothing to export', () => {
    expect(transactionsToCsv([])).toBe(`${TRANSACTION_CSV_COLUMNS.join(',')}\r\n`)
  })
})

describe('exportFilename', () => {
  it('uses the UTC date', () => {
    expect(exportFilename(new Date('2026-12-05T23:30:00Z'))).toBe('bridle-transactions-2026-12-05.csv')
  })
})

const VALID_A = 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7'
const VALID_B = 'GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H'

describe('parseAllowlistCsv', () => {
  it('parses a header plus rows, accepting quoted fields and embedded commas', () => {
    const csv = `${ALLOWLIST_CSV_COLUMNS.join(',')}\r\n"${VALID_A}","Acme, Inc."\r\n${VALID_B},Beta\r\n`
    const result = parseAllowlistCsv(csv)
    expect(result.rows).toEqual([
      { line: 2, address: VALID_A, label: 'Acme, Inc.' },
      { line: 3, address: VALID_B, label: 'Beta' },
    ])
    expect(result.errors).toEqual([])
  })

  it('handles embedded newlines and doubled quotes inside quoted fields', () => {
    const csv = `address,label\r\n${VALID_A},"Line one\nLine ""two"""\r\n`
    const result = parseAllowlistCsv(csv)
    expect(result.errors).toEqual([])
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0].label).toBe('Line one\nLine "two"')
  })

  it('accepts LF-only line endings and skips blank lines', () => {
    const csv = `address,label\n\n${VALID_A},Acme\n\n   \n${VALID_B},Beta\n`
    const result = parseAllowlistCsv(csv)
    expect(result.errors).toEqual([])
    expect(result.rows.map((r) => r.address)).toEqual([VALID_A, VALID_B])
  })

  it('reports the source line number of each row, counting blank lines', () => {
    const csv = `address,label\r\n\r\n${VALID_A},Acme\r\n\r\n${VALID_B},Beta\r\n`
    const result = parseAllowlistCsv(csv)
    expect(result.rows.map((r) => r.line)).toEqual([3, 5])
  })

  it('lists malformed rows with their line number and reason', () => {
    const csv = `address,label\r\nnot-an-address,Acme\r\n${VALID_A},Acme,extra\r\n${VALID_B},Beta\r\n`
    const result = parseAllowlistCsv(csv)
    expect(result.rows).toEqual([{ line: 4, address: VALID_B, label: 'Beta' }])
    expect(result.errors).toHaveLength(2)
    expect(result.errors[0]).toMatchObject({ line: 2 })
    expect(result.errors[1]).toMatchObject({ line: 3 })
  })

  it('reports an unterminated quoted field as an error rather than throwing', () => {
    const csv = `address,label\r\n${VALID_A},"unterminated\r\n`
    const result = parseAllowlistCsv(csv)
    expect(result.rows).toEqual([])
    expect(result.errors).toHaveLength(1)
    expect(result.errors[0].line).toBe(2)
  })

  it('treats a file without a header row as data when the first row is an address', () => {
    const csv = `${VALID_A},Acme\r\n${VALID_B},Beta\r\n`
    const result = parseAllowlistCsv(csv)
    expect(result.errors).toEqual([])
    expect(result.rows.map((r) => r.address)).toEqual([VALID_A, VALID_B])
  })

  it('returns no rows and no errors for an empty file', () => {
    expect(parseAllowlistCsv('')).toEqual({ rows: [], errors: [] })
    expect(parseAllowlistCsv('\r\n\r\n')).toEqual({ rows: [], errors: [] })
  })
})
