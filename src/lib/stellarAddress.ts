import { StrKey } from '@stellar/stellar-sdk'

/** Full StrKey checksum validation for a Stellar Ed25519 public key (G...). */
export function looksLikeStellarAddress(value: string): boolean {
  return StrKey.isValidEd25519PublicKey(value.trim())
}

/** Maximum number of entries allowed in the allowlist. */
export const ALLOWLIST_MAX_ENTRIES = 50

export type AllowlistCsvInvalidReason =
  | 'empty'
  | 'invalid-address'
  | 'duplicate-in-file'
  | 'duplicate-existing'
  | 'limit-exceeded'

export interface AllowlistCsvValidEntry {
  /** 1-based row number in the source CSV (header excluded). */
  row: number
  /** Trimmed, normalized address. */
  address: string
}

export interface AllowlistCsvInvalidRow {
  /** 1-based row number in the source CSV (header excluded). */
  row: number
  /** Raw value as it appeared in the CSV. */
  raw: string
  reason: AllowlistCsvInvalidReason
  message: string
}

export interface AllowlistCsvValidationResult {
  valid: AllowlistCsvValidEntry[]
  invalid: AllowlistCsvInvalidRow[]
  /** True when the number of valid entries would exceed the allowlist limit. */
  limitExceeded: boolean
  /** Number of entries already present before the import. */
  existingCount: number
  /** Maximum number of entries allowed in the allowlist. */
  limit: number
}

export interface ValidateAllowlistCsvOptions {
  /** Existing allowlist entries to check duplicates against. */
  existing?: readonly string[]
  /** Maximum number of entries allowed in the allowlist (defaults to 50). */
  limit?: number
}

function normalizeAddress(value: string): string {
  return value.trim()
}

/**
 * Validate candidate addresses for allowlist CSV import.
 *
 * Each candidate is trimmed and validated with {@link looksLikeStellarAddress}.
 * Duplicates are detected both within the file and against existing entries.
 * The allowlist limit is enforced against existing entries plus valid new ones;
 * entries beyond the limit are reported as invalid with reason `limit-exceeded`.
 */
export function validateAllowlistCsv(
  candidates: readonly string[],
  options: ValidateAllowlistCsvOptions = {},
): AllowlistCsvValidationResult {
  const existing = options.existing ?? []
  const limit = options.limit ?? ALLOWLIST_MAX_ENTRIES

  const existingSet = new Set(existing.map(normalizeAddress))
  const seenInFile = new Set<string>()

  const valid: AllowlistCsvValidEntry[] = []
  const invalid: AllowlistCsvInvalidRow[] = []
  let limitExceeded = false

  candidates.forEach((raw, index) => {
    const row = index + 1
    const address = normalizeAddress(raw)

    if (address.length === 0) {
      invalid.push({
        row,
        raw,
        reason: 'empty',
        message: 'Address is empty.',
      })
      return
    }

    if (!looksLikeStellarAddress(address)) {
      invalid.push({
        row,
        raw,
        reason: 'invalid-address',
        message: 'Not a valid Stellar address.',
      })
      return
    }

    if (seenInFile.has(address)) {
      invalid.push({
        row,
        raw,
        reason: 'duplicate-in-file',
        message: 'Duplicate address within the file.',
      })
      return
    }

    if (existingSet.has(address)) {
      invalid.push({
        row,
        raw,
        reason: 'duplicate-existing',
        message: 'Address is already in the allowlist.',
      })
      return
    }

    if (existing.length + valid.length >= limit) {
      limitExceeded = true
      invalid.push({
        row,
        raw,
        reason: 'limit-exceeded',
        message: `Allowlist limit of ${limit} entries exceeded.`,
      })
      return
    }

    seenInFile.add(address)
    valid.push({ row, address })
  })

  return {
    valid,
    invalid,
    limitExceeded,
    existingCount: existing.length,
    limit,
  }
}