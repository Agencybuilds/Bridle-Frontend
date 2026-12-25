import type { TransactionOut } from '../api/types'
import { toDisplayAmount, toRawUnits } from './decimal'
import { describeRejection } from './rejectionReasons'
import { isKnownToken } from './tokens'

/**
 * One CSV cell (RFC 4180). Text that a spreadsheet would run as a formula
 * (starting with = + - @ or a tab/CR) gets a leading apostrophe, so a
 * hostile `detail` string can't execute when the file is opened.
 */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return ''
  let text = String(value)
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/**
 * Bridle Backend stores UTC. If a timestamp ever arrives without a zone
 * (some databases drop it), read it as UTC rather than as browser-local time.
 */
export function toUtcIso(timestamp: string): string {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(timestamp)
  const date = new Date(hasZone ? timestamp : `${timestamp}Z`)
  return Number.isNaN(date.getTime()) ? timestamp : date.toISOString()
}

export const TRANSACTION_CSV_COLUMNS = [
  'created_at_utc',
  'id',
  'status',
  'amount',
  'token',
  'amount_raw_units',
  'destination',
  'agent',
  'rejection_reason',
  'reason',
  'detail',
  'payment_tx_hash',
  'contract_tx_hash',
  'source',
] as const

/**
 * Transactions as CSV text. `amount` is an exact decimal string in whole
 * tokens (e.g. "12.5"), never a float; it is left empty for a token whose
 * decimals aren't verified, and `amount_raw_units` always has the exact
 * on-chain integer.
 */
export function transactionsToCsv(transactions: TransactionOut[]): string {
  const rows = transactions.map((tx) => [
    toUtcIso(tx.created_at),
    tx.id,
    tx.status,
    isKnownToken(tx.token) ? toDisplayAmount(tx.amount, tx.token) : '',
    tx.token,
    toRawUnits(tx.amount),
    tx.destination,
    tx.agent,
    tx.rejection_reason,
    tx.status === 'rejected' ? describeRejection(tx.rejection_reason) : '',
    tx.detail,
    tx.payment_tx_hash,
    tx.contract_tx_hash,
    tx.source,
  ])
  return [TRANSACTION_CSV_COLUMNS as readonly string[], ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

/** Most rows one export reads (25 requests at the backend's 200-row page size). */
export const EXPORT_MAX_ROWS = 5_000

/** e.g. bridle-transactions-2026-12-05.csv (UTC date). */
export function exportFilename(now: Date = new Date()): string {
  return `bridle-transactions-${now.toISOString().slice(0, 10)}.csv`
}

/** One parsed CSV record, with the 1-based line number where it started. */
export interface CsvRow {
  line: number
  cells: string[]
}

/**
 * RFC 4180 parser: quoted fields may contain commas, doubled quotes and
 * newlines; records end with CRLF, LF or CR. A trailing newline does not
 * produce an empty record. Blank lines are skipped. Throws on an unterminated
 * quoted field so callers can report the line.
 */
export function parseCsv(text: string): CsvRow[] {
  const rows: CsvRow[] = []
  let cells: string[] = []
  let field = ''
  let inQuotes = false
  let fieldStarted = false
  let line = 1
  let recordLine = 1
  let i = 0

  const endRecord = () => {
    cells.push(field)
    const isBlank = cells.length === 1 && cells[0].trim() === ''
    if (!isBlank) rows.push({ line: recordLine, cells })
    cells = []
    field = ''
    fieldStarted = false
  }

  while (i < text.length) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i += 1
        continue
      }
      if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && text[i + 1] === '\n') {
          field += '\r\n'
          i += 2
        } else {
          field += ch
          i += 1
        }
        line += 1
        continue
      }
      field += ch
      i += 1
      continue
    }

    if (ch === '"' && !fieldStarted) {
      inQuotes = true
      fieldStarted = true
      i += 1
      continue
    }
    if (ch === ',') {
      cells.push(field)
      field = ''
      fieldStarted = false
      i += 1
      continue
    }
    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i += 2
      else i += 1
      endRecord()
      line += 1
      recordLine = line
      continue
    }
    field += ch
    fieldStarted = true
    i += 1
  }

  if (inQuotes) {
    throw new Error(`Unterminated quoted field starting on line ${recordLine}`)
  }
  if (fieldStarted || field !== '' || cells.length > 0) {
    endRecord()
  }
  return rows
}

/** Maximum number of entries one allowlist import may add. */
export const ALLOWLIST_IMPORT_LIMIT = 50

export interface AllowlistCandidate {
  line: number
  address: string
  label: string
}

export interface AllowlistImportIssue {
  line: number
  message: string
}

export interface AllowlistImportResult {
  candidates: AllowlistCandidate[]
  issues: AllowlistImportIssue[]
  /** True when valid rows were dropped because the limit was reached. */
  limitExceeded: boolean
  /** Number of valid rows found, including any dropped by the limit. */
  validCount: number
}

const ADDRESS_HEADER = /^(address|wallet|account|public[ _-]?key)$/i
const LABEL_HEADER = /^(label|name|merchant|note)$/i

/**
 * Map parsed CSV rows to allowlist candidates. The first row is treated as a
 * header when it names an address column (e.g. `address,label`); otherwise
 * every row is data and the first cell is the address, the second the label.
 * Rows with a missing or malformed address are reported in `issues` with
 * their line number. At most `limit` valid rows are returned; extra valid
 * rows are counted in `validCount` and flagged via `limitExceeded`.
 */
export function parseAllowlistCsv(
  text: string,
  isValidAddress: (address: string) => boolean,
  limit: number = ALLOWLIST_IMPORT_LIMIT,
): AllowlistImportResult {
  const rows = parseCsv(text)
  const issues: AllowlistImportIssue[] = []
  const candidates: AllowlistCandidate[] = []
  let validCount = 0
  let limitExceeded = false

  let addressIndex = 0
  let labelIndex = 1
  let start = 0

  if (rows.length > 0) {
    const header = rows[0].cells.map((cell) => cell.trim())
    const foundAddress = header.findIndex((cell) => ADDRESS_HEADER.test(cell))
    if (foundAddress !== -1) {
      addressIndex = foundAddress
      const foundLabel = header.findIndex((cell) => LABEL_HEADER.test(cell))
      labelIndex = foundLabel !== -1 ? foundLabel : -1
      start = 1
    }
  }

  for (let r = start; r < rows.length; r += 1) {
    const row = rows[r]
    const address = (row.cells[addressIndex] ?? '').trim()
    const label = labelIndex >= 0 ? (row.cells[labelIndex] ?? '').trim() : ''
    if (address === '') {
      issues.push({ line: row.line, message: 'Missing address' })
      continue
    }
    if (!isValidAddress(address)) {
      issues.push({ line: row.line, message: `Invalid address: ${address}` })
      continue
    }
    validCount += 1
    if (candidates.length >= limit) {
      limitExceeded = true
      continue
    }
    candidates.push({ line: row.line, address, label })
  }

  return { candidates, issues, limitExceeded, validCount }
}
