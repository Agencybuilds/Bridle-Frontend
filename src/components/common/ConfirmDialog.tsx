import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react'
import { useEffect, useId, useRef } from 'react'
import { useOptionalWallet } from '../../context/walletState'
import { EXPECTED_NETWORK_NAME, isExpectedNetwork, networkMismatchMessage } from '../../lib/network'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description?: ReactNode
  /**
   * Plain-language sentences summarising every change being confirmed.
   * Rendered as a labelled list above the technical diff so the dialog's
   * accessible description includes them.
   */
  summary?: readonly string[]
  confirmLabel?: string
  cancelLabel?: string
  /** 'danger' is reserved for the kill switch and other hard-stop actions — see README "Accessibility and trust signals". */
  tone?: 'default' | 'danger'
  busy?: boolean
  busyLabel?: string
  errorMessage?: string | null
  onConfirm: () => void
  onCancel: () => void
  children?: ReactNode
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Modal confirm step shown before every owner signature.
 *
 * Keyboard behaviour (WAI-ARIA dialog pattern):
 * - on open, focus moves to Cancel, the safe choice, so Enter never signs by accident
 * - Tab / Shift+Tab cycle inside the dialog only
 * - Escape cancels, unless a signature is in flight
 * - on close, focus returns to the element that opened it
 */
export function ConfirmDialog(props: ConfirmDialogProps) {
  if (!props.open) return null
  return <DialogPanel {...props} />
}

function DialogPanel({
  title,
  description,
  summary,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  busy = false,
  busyLabel = 'Working…',
  errorMessage,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const summaryId = useId()
  const summaryItems = summary?.filter((line) => line.trim().length > 0) ?? []
  const describedBy = [description ? descriptionId : null, summaryItems.length > 0 ? summaryId : null]
    .filter((id): id is string => id !== null)
    .join(' ')
  // Every confirm step in this app precedes an owner signature, so it names
  // the network and refuses to continue if Freighter is on another one.
  // (Outside a WalletProvider — isolated component tests — there is no wallet to check.)
  const wallet = useOptionalWallet()
  const networkMismatch = wallet !== null && !isExpectedNetwork(wallet.networkPassphrase)
  const panelRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    cancelRef.current?.focus()
    return () => {
      // Return focus to whatever opened the dialog, if it's still on the page.
      if (opener && opener.isConnected) opener.focus()
    }
  }, [])

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      if (!busy) onCancel()
      return
    }
    if (event.key !== 'Tab' || !panelRef.current) return
    const focusable = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    if (focusable.length === 0) {
      event.preventDefault()
      return
    }
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (event.shiftKey && (active === first || !panelRef.current.contains(active))) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (active === last || !panelRef.current.contains(active))) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onKeyDown={handleKeyDown}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy || undefined}
        aria-busy={busy || undefined}
        className="w-full max-w-md rounded-xl border border-border bg-paper p-6 shadow-xl"
      >
        <h2 id={titleId} className="text-base font-semibold text-ink">
          {title}
        </h2>
        {description && (
          <p id={descriptionId} className="mt-2 text-sm text-ink-muted">
            {description}
          </p>
        )}
        {summaryItems.length > 0 && (
          <div id={summaryId} className="mt-4 rounded-md bg-paper-muted px-3 py-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Summary of changes</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink">
              {summaryItems.map((line, index) => (
                <li key={`${index}-${line}`}>{line}</li>
              ))}
            </ul>
          </div>
        )}
        {children && <div className="mt-4">{children}</div>}
        {wallet && (
          <p className="mt-4 flex items-center justify-between gap-3 rounded-md bg-paper-muted px-3 py-2 text-sm">
            <span className="text-ink-muted">Signs on network</span>
            <span className="font-semibold text-ink">{EXPECTED_NETWORK_NAME}</span>
          </p>
        )}
        {networkMismatch && (
          <p className="mt-4 rounded-md border border-blocked bg-blocked-soft px-3 py-2 text-sm text-ink" role="alert">
            {networkMismatchMessage(wallet?.networkPassphrase)}
          </p>
        )}
        {errorMessage && (
          <p className="mt-4 rounded-md bg-blocked-soft px-3 py-2 text-sm text-blocked" role="alert">
            {errorMessage}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted hover:bg-paper-muted disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy || networkMismatch}
            className={`rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-60 ${
              tone === 'danger' ? 'bg-blocked text-on-blocked hover:opacity-90' : 'bg-accent text-on-accent hover:bg-accent-hover'
            }`}
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
