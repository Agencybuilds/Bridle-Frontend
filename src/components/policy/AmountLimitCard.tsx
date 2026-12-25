import { useId, useState } from 'react'
import { Card } from '../common/Card'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { DiffRow } from '../common/DiffRow'
import { MoneyAmount } from '../common/MoneyAmount'
import { formatMoney, isValidAmountInput, toDisplayAmount, toSmallestUnit } from '../../lib/decimal'
import { isKnownToken, symbolFor } from '../../lib/tokens'

/**
 * A cap increase of more than this multiple of the current cap is treated as a
 * "sharp raise" and requires an explicit acknowledgement before signing.
 * Exactly 10x does not warn; anything strictly greater than 10x does.
 */
export const SHARP_RAISE_MULTIPLIER = 10

/** True when `newSmallestUnit` is strictly more than 10x `currentSmallestUnit`. */
export function isSharpRaise(currentSmallestUnit: string, newSmallestUnit: string): boolean {
  const current = BigInt(currentSmallestUnit)
  const next = BigInt(newSmallestUnit)
  return next > current * BigInt(SHARP_RAISE_MULTIPLIER)
}

/** A value proposed by a blocked-payment shortcut. Smallest units. */
export interface LimitSuggestion {
  smallestUnit: string
  /** Why this value: shown in the card and the confirm step. */
  reason: string
}

interface AmountLimitCardProps {
  title: string
  helpText: string
  currentSmallestUnit: string
  token: string
  onSave: (newSmallestUnit: string) => Promise<void>
  saving: boolean
  saveError: string | null
  suggestion?: LimitSuggestion
  /** Show the midnight 2x note (daily cap only). */
  showMidnightNote?: boolean
}

const MIDNIGHT_NOTE_DOCS_URL = 'https://docs.bridle.example/limits#midnight-utc'

/** Plain-language note about the contract's midnight UTC edge, with a docs link. */
function MidnightNote() {
  const [open, setOpen] = useState(false)
  const tooltipId = useId()
  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        aria-label="About the midnight UTC limit"
        aria-describedby={open ? tooltipId : undefined}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false)
        }}
        className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-border text-xs font-medium text-ink-muted hover:border-accent hover:text-ink focus:border-accent"
      >
        i
      </button>
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className="absolute left-0 top-full z-10 mt-1 w-64 rounded-md border border-border bg-paper px-3 py-2 text-xs text-ink shadow-md"
        >
          Across midnight UTC the contract can allow up to twice this cap, because the daily window resets. It's
          temporary and goes back to normal after the reset.{' '}
          <a href={MIDNIGHT_NOTE_DOCS_URL} target="_blank" rel="noreferrer" className="text-accent underline">
            Learn more
          </a>
        </span>
      )}
    </span>
  )
}

/** Shared by the daily cap and per-call max forms — same shape, different contract call. */
export function AmountLimitCard(props: AmountLimitCardProps) {
  if (props.readOnly) {
    return (
      <Card title={props.title}>
        <p className="mb-3 text-sm text-ink-muted">{props.helpText}</p>
        <p className="text-sm text-ink-muted">
          Current: <MoneyAmount amount={props.currentSmallestUnit} token={props.token} className="font-medium text-ink" />
        </p>
      </Card>
    )
  }
  // A limit in a token whose decimals aren't verified can't be edited: the
  // typed amount would have to be scaled by a guess. Show it read-only.
  if (!isKnownToken(props.token)) return <UnverifiedLimitCard {...props} />
  return <EditableAmountLimitCard {...props} />
}

function UnverifiedLimitCard({ title, helpText, currentSmallestUnit, token, showMidnightNote }: AmountLimitCardProps) {
  return (
    <Card title={title}>
      <p className="mb-3 text-sm text-ink-muted">{helpText}</p>
      <p className="mb-3 text-sm text-ink-muted">
        Current: <MoneyAmount amount={currentSmallestUnit} token={token} className="font-medium text-ink" />
        {showMidnightNote && <MidnightNote />}
      </p>
      <div role="note" className="rounded-md border border-warning bg-warning-soft px-3 py-2 text-sm text-ink">
        <p className="font-medium">Editing is blocked for this token</p>
        <p className="mt-1 text-ink-muted">
          Bridle doesn't know how many decimal places {symbolFor(token)} uses, so it can't turn an amount you type into the
          right on-chain value. Ask your operator to verify the token's decimals and add it to{' '}
          <code className="font-mono text-xs">VITE_TOKEN_DECIMALS</code>, then reload.
        </p>
      </div>
    </Card>
  )
}

function EditableAmountLimitCard({ title, helpText, currentSmallestUnit, token, onSave, saving, saveError, suggestion, showMidnightNote }: AmountLimitCardProps) {
  const currentDisplay = toDisplayAmount(currentSmallestUnit, token)
  // A shortcut only proposes a raise. If the limit is already high enough
  // (the owner changed it since the payment was blocked), say so instead.
  const suggestionNeeded = suggestion !== undefined && BigInt(suggestion.smallestUnit) > BigInt(currentSmallestUnit)
  const [draft, setDraft] = useState(() => (suggestionNeeded ? toDisplayAmount(suggestion.smallestUnit, token) : currentDisplay))
  const [confirmOpen, setConfirmOpen] = useState(suggestionNeeded)
  const [sharpRaiseAcknowledged, setSharpRaiseAcknowledged] = useState(false)

  const valid = isValidAmountInput(draft, token)
  let newSmallestUnit: string | null = null
  if (valid) {
    try {
      newSmallestUnit = toSmallestUnit(draft, token)
    } catch {
      newSmallestUnit = null
    }
  }
  const hasChanged = newSmallestUnit !== null && newSmallestUnit !== currentSmallestUnit
  const isLoosening = newSmallestUnit !== null && BigInt(newSmallestUnit) > BigInt(currentSmallestUnit)
  const isSharpRaiseChange = newSmallestUnit !== null && isSharpRaise(currentSmallestUnit, newSmallestUnit)
  const canConfirm = !isSharpRaiseChange || sharpRaiseAcknowledged

  return (
    <Card title={title}>
      <p className="mb-3 text-sm text-ink-muted">{helpText}</p>
      <p className="mb-3 text-sm text-ink-muted">
        Current: <span className="font-medium text-ink">{formatMoney(currentSmallestUnit, token)}</span>
        {showMidnightNote && <MidnightNote />}
      </p>
      {suggestion && (
        <p role="status" className="mb-3 rounded-md bg-accent-soft px-3 py-2 text-sm text-ink">
          {suggestionNeeded
            ? `${suggestion.reason} The new value is filled in below; nothing changes until you sign.`
            : `The ${title.toLowerCase()} is already ${formatMoney(currentSmallestUnit, token)}, which is enough for that payment now. Nothing to change.`}
        </p>
      )}
      <div className="flex gap-2">
        <input
          type="text"
          inputMode="decimal"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="w-full rounded-md border border-border bg-paper px-3 py-2 text-sm text-ink focus:border-accent"
          aria-label={title}
        />
        <button
          type="button"
          disabled={!hasChanged}
          onClick={() => {
            setSharpRaiseAcknowledged(false)
            setConfirmOpen(true)
          }}
          className="shrink-0 rounded-md bg-accent px-3 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover disabled:opacity-40"
        >
          Save
        </button>
      </div>
      {draft.trim() !== '' && !valid && <p className="mt-2 text-sm text-blocked">Enter a positive number.</p>}

      <ConfirmDialog
        open={confirmOpen}
        title={`Update ${title.toLowerCase()}?`}
        description={
          isLoosening
            ? 'This raises the limit — the agent will be able to spend more than before.'
            : 'This lowers the limit — some payments the agent could make today may start being blocked.'
        }
        confirmLabel="Sign & save"
        busy={saving}
        confirmDisabled={!canConfirm}
        errorMessage={saveError}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => {
          if (!newSmallestUnit || !canConfirm) return
          try {
            await onSave(newSmallestUnit)
            setConfirmOpen(false)
          } catch {
            // Dialog stays open; saveError (from the caller's mutation state) explains what happened.
          }
        }}
      >
        {suggestion && suggestionNeeded && <p className="mb-3 text-sm text-ink-muted">{suggestion.reason}</p>}
        <DiffRow label={title} from={formatMoney(currentSmallestUnit, token)} to={formatMoney(newSmallestUnit ?? currentSmallestUnit, token)} />
        {isSharpRaiseChange && (
          <div role="alert" className="mt-3 rounded-md border border-warning bg-warning-soft px-3 py-2 text-sm text-ink">
            <p className="font-medium">This raises the limit by more than 10x</p>
            <p className="mt-1 text-ink-muted">
              The new cap is more than {SHARP_RAISE_MULTIPLIER} times the current cap. Check for an extra zero before you sign.
            </p>
            <label className="mt-2 flex items-start gap-2 text-ink">
              <input
                type="checkbox"
                checked={sharpRaiseAcknowledged}
                onChange={(event) => setSharpRaiseAcknowledged(event.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
              <span>I've checked the new amount and want to raise the limit by more than 10x.</span>
            </label>
          </div>
        )}
      </ConfirmDialog>
    </Card>
  )
}
