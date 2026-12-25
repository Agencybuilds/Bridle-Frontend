import { useEffect, useMemo, useRef, useState } from 'react'
import type { AllowlistEntry } from '../../api/types'
import { looksLikeStellarAddress } from '../../lib/stellarAddress'
import { Card } from '../common/Card'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { DiffRow } from '../common/DiffRow'

/** Maximum number of destinations the policy allows. */
export const ALLOWLIST_LIMIT = 50

export interface CsvRowError {
  /** 1-based line number in the pasted/uploaded CSV, counting the header. */
  row: number
  reason: string
}

export interface CsvParseResult {
  valid: { destination: string; category: string }[]
  invalid: CsvRowError[]
}

/**
 * Parse a CSV of `label,address` rows (an optional header row is skipped).
 * Addresses are validated with `looksLikeStellarAddress`; duplicates within
 * the file and rows already on the allowlist are reported as invalid.
 */
export function parseAllowlistCsv(text: string, existing: AllowlistEntry[]): CsvParseResult {
  const valid: { destination: string; category: string }[] = []
  const invalid: CsvRowError[] = []
  const seen = new Set(existing.map((entry) => entry.destination))
  const lines = text.split(/\r?\n/)

  lines.forEach((rawLine, index) => {
    const row = index + 1
    const line = rawLine.trim()
    if (line === '') return

    const cells = line.split(',').map((cell) => cell.trim().replace(/^"(.*)"$/, '$1').trim())
    if (index === 0 && /^(label|name|category)$/i.test(cells[0] ?? '') && /^(address|destination)$/i.test(cells[1] ?? '')) {
      return
    }

    const [category = '', destination = ''] = cells
    if (cells.length < 2 || destination === '') {
      invalid.push({ row, reason: 'Expected two columns: label, address' })
      return
    }
    if (category === '') {
      invalid.push({ row, reason: 'Missing label' })
      return
    }
    if (!looksLikeStellarAddress(destination)) {
      invalid.push({ row, reason: 'Not a valid Stellar address' })
      return
    }
    if (seen.has(destination)) {
      invalid.push({ row, reason: 'Address is already on the allowlist or duplicated in this file' })
      return
    }
    seen.add(destination)
    valid.push({ destination, category })
  })

  return { valid, invalid }
}

type SortKey = 'label' | 'address'
type SortDirection = 'asc' | 'desc'

interface AllowlistManagerProps {
  allowlist: AllowlistEntry[]
  onAdd: (destination: string, category: string) => Promise<void>
  onRemove: (destination: string) => Promise<void>
  saving: boolean
  error: string | null
  /** Set by the "Approve this destination" shortcut on a blocked payment. */
  suggestedDestination?: string
  readOnly?: boolean
}

export function AllowlistManager({ allowlist, onAdd, onRemove, saving, error, suggestedDestination, readOnly = false }: AllowlistManagerProps) {
  const [destination, setDestination] = useState(suggestedDestination ?? '')
  const labelRef = useRef<HTMLInputElement>(null)
  const suggestionAlreadyListed = suggestedDestination !== undefined && allowlist.some((entry) => entry.destination === suggestedDestination)

  // The address is filled in; the label is the one thing the owner has to
  // add, so focus it. Only on arrival from the shortcut, not on later renders.
  const focusLabelOnArrival = useRef(!readOnly && suggestedDestination !== undefined && !suggestionAlreadyListed)
  useEffect(() => {
    if (focusLabelOnArrival.current) labelRef.current?.focus()
  }, [])
  const [category, setCategory] = useState('')
  const [confirmAdd, setConfirmAdd] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('label')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  const [csvText, setCsvText] = useState('')
  const [csvPreview, setCsvPreview] = useState<CsvParseResult | null>(null)
  const [confirmImport, setConfirmImport] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)

  const destinationValid = looksLikeStellarAddress(destination)
  const categoryValid = category.trim().length > 0
  const alreadyListed = allowlist.some((entry) => entry.destination === destination.trim())

  const remainingSlots = Math.max(0, ALLOWLIST_LIMIT - allowlist.length)
  const importOverLimit = csvPreview !== null && csvPreview.valid.length > remainingSlots

  const visibleEntries = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = query === ''
      ? allowlist
      : allowlist.filter(
          (entry) =>
            entry.category.toLowerCase().includes(query) || entry.destination.toLowerCase().includes(query),
        )
    const sorted = [...filtered].sort((a, b) => {
      const left = sortKey === 'label' ? a.category : a.destination
      const right = sortKey === 'label' ? b.category : b.destination
      const cmp = left.localeCompare(right, undefined, { sensitivity: 'base' })
      return sortDirection === 'asc' ? cmp : -cmp
    })
    return sorted
  }, [allowlist, search, sortKey, sortDirection])

  const handleCsvFile = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : ''
      setCsvText(text)
      setCsvPreview(parseAllowlistCsv(text, allowlist))
      setImportError(null)
    }
    reader.readAsText(file)
  }

  const handlePreviewCsv = () => {
    setCsvPreview(parseAllowlistCsv(csvText, allowlist))
    setImportError(null)
  }

  return (
    <Card title="Allowed destinations">
      <p className="mb-3 text-sm text-ink-muted">
        The agent can only send payments to addresses on this list. Give each one a name — it's on-chain, so it's
        visible to anyone who reads policy state, but it makes the list recognizable instead of a wall of addresses.
      </p>

      <div className="mb-3 flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor="allowlist-search" className="mb-1 block text-xs font-medium text-ink-muted">
            Search destinations
          </label>
          <input
            id="allowlist-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filter by label or address"
            className="w-full rounded-md border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent"
          />
        </div>
        <div className="shrink-0">
          <label htmlFor="allowlist-sort" className="mb-1 block text-xs font-medium text-ink-muted">
            Sort by
          </label>
          <select
            id="allowlist-sort"
            value={`${sortKey}:${sortDirection}`}
            onChange={(event) => {
              const [key, direction] = event.target.value.split(':') as [SortKey, SortDirection]
              setSortKey(key)
              setSortDirection(direction)
            }}
            className="rounded-md border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent"
          >
            <option value="label:asc">Label (A–Z)</option>
            <option value="label:desc">Label (Z–A)</option>
            <option value="address:asc">Address (A–Z)</option>
            <option value="address:desc">Address (Z–A)</option>
          </select>
        </div>
      </div>

      <p role="status" aria-live="polite" className="mb-2 min-h-[1.25rem] text-xs text-ink-muted">
        {allowlist.length === 0
          ? ''
          : `${visibleEntries.length} of ${allowlist.length} destination${allowlist.length === 1 ? '' : 's'} shown`}
      </p>

      <ul className="mb-4 min-h-[3.5rem] divide-y divide-border rounded-md border border-border">
        {allowlist.length === 0 && <li className="p-3 text-sm text-ink-muted">No destinations approved yet.</li>}
        {allowlist.length > 0 && visibleEntries.length === 0 && (
          <li className="p-3 text-sm text-ink-muted">No destinations match your search.</li>
        )}
        {visibleEntries.map((entry) => (
          <li key={entry.destination} className="flex items-center justify-between gap-3 p-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium text-ink">{entry.category}</p>
              <p className="truncate font-mono text-xs text-ink-muted">{entry.destination}</p>
            </div>
            {!readOnly && (
              <button
                type="button"
                onClick={() => setConfirmRemove(entry.destination)}
                className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-blocked hover:bg-blocked-soft"
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>

      {suggestedDestination && (
        <p role="status" className="mb-3 rounded-md bg-accent-soft px-3 py-2 text-sm text-ink">
          {suggestionAlreadyListed
            ? 'That destination is already approved, so payments to it are no longer blocked for this reason.'
            : "The blocked payment's address is filled in below. Give it a label, then approve it; nothing changes until you sign."}
        </p>
      )}
      <div className="space-y-2">
        <input
          ref={labelRef}
          aria-label="Destination label"
          placeholder="Label, e.g. OpenAI API"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="w-full rounded-md border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent"
        />
        <input
          aria-label="Destination Stellar address"
          placeholder="Stellar address (G...)"
          value={destination}
          onChange={(event) => setDestination(event.target.value)}
          className="w-full rounded-md border border-border bg-paper px-3 py-2 text-sm font-mono text-ink focus:border-accent"
        />
        {destination.trim() !== '' && !destinationValid && <p className="text-sm text-blocked">That doesn't look like a valid Stellar address.</p>}
        {destinationValid && alreadyListed && <p className="text-sm text-warning">This destination is already approved.</p>}
        <button
          type="button"
          disabled={!destinationValid || !categoryValid || alreadyListed || allowlist.length >= ALLOWLIST_LIMIT}
          onClick={() => setConfirmAdd(true)}
          className="w-full rounded-md bg-accent px-3 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover disabled:opacity-40"
        >
          Approve destination
        </button>
        {allowlist.length >= ALLOWLIST_LIMIT && (
          <p className="text-sm text-warning">
            The allowlist is full ({ALLOWLIST_LIMIT} of {ALLOWLIST_LIMIT}). Remove a destination before adding another.
          </p>
        )}
      </div>

      <div className="mt-6 space-y-2 border-t border-border pt-4">
        <h3 className="text-sm font-medium text-ink">Import from CSV</h3>
        <p className="text-xs text-ink-muted">
          One destination per line as <span className="font-mono">label, address</span>. A header row is optional.
          {remainingSlots < ALLOWLIST_LIMIT && ` ${remainingSlots} of ${ALLOWLIST_LIMIT} slots remaining.`}
        </p>
        <label htmlFor="allowlist-csv-file" className="block text-xs font-medium text-ink-muted">
          CSV file
        </label>
        <input
          id="allowlist-csv-file"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => handleCsvFile(event.target.files?.[0])}
          className="block w-full text-sm text-ink"
        />
        <label htmlFor="allowlist-csv-paste" className="block text-xs font-medium text-ink-muted">
          Or paste CSV
        </label>
        <textarea
          id="allowlist-csv-paste"
          rows={3}
          value={csvText}
          onChange={(event) => {
            setCsvText(event.target.value)
            setCsvPreview(null)
          }}
          placeholder={'OpenAI API, GABC...\nAnthropic, GDEF...'}
          className="w-full rounded-md border border-border bg-paper px-3 py-2 font-mono text-xs text-ink focus:border-accent"
        />
        <button
          type="button"
          disabled={csvText.trim() === ''}
          onClick={handlePreviewCsv}
          className="w-full rounded-md border border-border px-3 py-2 text-sm font-medium text-ink hover:bg-accent-soft disabled:opacity-40"
        >
          Preview import
        </button>

        {csvPreview && (
          <div className="space-y-2 rounded-md border border-border p-3 text-sm">
            <p className="font-medium text-ink">
              {csvPreview.valid.length} valid row{csvPreview.valid.length === 1 ? '' : 's'},{' '}
              {csvPreview.invalid.length} invalid row{csvPreview.invalid.length === 1 ? '' : 's'}
            </p>
            {csvPreview.valid.length > 0 && (
              <ul className="max-h-40 space-y-1 overflow-y-auto">
                {csvPreview.valid.map((entry) => (
                  <li key={entry.destination} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-ink">{entry.category}</span>
                    <span className="truncate font-mono text-ink-muted">{entry.destination}</span>
                  </li>
                ))}
              </ul>
            )}
            {csvPreview.invalid.length > 0 && (
              <div>
                <p className="text-xs font-medium text-blocked">Invalid rows</p>
                <ul className="mt-1 space-y-1 text-xs text-blocked">
                  {csvPreview.invalid.map((rowError) => (
                    <li key={`${rowError.row}-${rowError.reason}`}>
                      Row {rowError.row}: {rowError.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {importOverLimit && (
              <p role="alert" className="text-sm text-blocked">
                This import has {csvPreview.valid.length} valid rows but only {remainingSlots} slot
                {remainingSlots === 1 ? '' : 's'} remain (limit {ALLOWLIST_LIMIT}). Remove rows or destinations and
                preview again.
              </p>
            )}
            {importError && <p className="text-sm text-blocked">{importError}</p>}
            <button
              type="button"
              disabled={csvPreview.valid.length === 0 || importOverLimit || importing || saving}
              onClick={() => setConfirmImport(true)}
              className="w-full rounded-md bg-accent px-3 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover disabled:opacity-40"
            >
              Import {csvPreview.valid.length} destination{csvPreview.valid.length === 1 ? '' : 's'}
            </button>
          </div>
        )}
      </div>

          <ConfirmDialog
            open={confirmAdd}
            title="Approve this destination?"
            description="The agent will be able to send payments here as soon as this is signed and submitted."
            confirmLabel="Sign & approve"
            busy={saving}
            errorMessage={error}
            onCancel={() => setConfirmAdd(false)}
            onConfirm={async () => {
              try {
                await onAdd(destination.trim(), category.trim())
                setConfirmAdd(false)
                setDestination('')
                setCategory('')
              } catch {
                // Dialog stays open; `error` explains what happened.
              }
            }}
          >
            <DiffRow label={category || 'New destination'} from="Not approved" to={destination} />
          </ConfirmDialog>

      <ConfirmDialog
        open={confirmImport}
        title="Import these destinations?"
        description="Each destination will be added to the allowlist once this is signed and submitted."
        confirmLabel="Sign & import"
        busy={importing || saving}
        errorMessage={importError ?? error}
        onCancel={() => setConfirmImport(false)}
        onConfirm={async () => {
          if (!csvPreview) return
          setImporting(true)
          setImportError(null)
          try {
            for (const entry of csvPreview.valid) {
              await onAdd(entry.destination, entry.category)
            }
            setConfirmImport(false)
            setCsvPreview(null)
            setCsvText('')
          } catch (err) {
            setImportError(err instanceof Error ? err.message : 'Import failed.')
          } finally {
            setImporting(false)
          }
        }}
      >
        <ul className="max-h-40 space-y-1 overflow-y-auto text-xs">
          {csvPreview?.valid.map((entry) => (
            <li key={entry.destination} className="flex items-center justify-between gap-2">
              <span className="truncate font-medium text-ink">{entry.category}</span>
              <span className="truncate font-mono text-ink-muted">{entry.destination}</span>
            </li>
          ))}
        </ul>
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmRemove !== null}
        title="Remove this destination?"
        description="The agent will no longer be able to send payments here."
        tone="danger"
        confirmLabel="Sign & remove"
        busy={saving}
        errorMessage={error}
        onCancel={() => setConfirmRemove(null)}
        onConfirm={async () => {
          if (!confirmRemove) return
          try {
            await onRemove(confirmRemove)
            setConfirmRemove(null)
          } catch {
            // Dialog stays open; `error` explains what happened.
          }
        }}
      />
    </Card>
  )
}
