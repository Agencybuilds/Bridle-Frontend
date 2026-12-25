import { useEffect, useRef, useState } from 'react'

/** What the owner sees when a render error is caught. See ErrorBoundary. */
export function CrashFallback({ scope, errorId, onRetry }: { scope: 'app' | 'page'; errorId: string; onRetry: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [copyResult, setCopyResult] = useState<'copied' | 'failed' | null>(null)

  // If the crash removed the focused element, focus fell back to <body>.
  // Put it here so keyboard users continue from the message. Focus that is
  // still somewhere useful (the nav, say) is left alone; role="alert"
  // announces the message either way.
  useEffect(() => {
    if (!document.activeElement || document.activeElement === document.body) headingRef.current?.focus()
  }, [])

  async function copyId() {
    try {
      // Rejects without permission; undefined on plain-http origins.
      await navigator.clipboard.writeText(errorId)
      setCopyResult('copied')
    } catch {
      setCopyResult('failed')
    }
  }

  const card = (
    <div className="rounded-lg border border-border bg-paper p-6 text-center">
      <div role="alert">
        <h1 ref={headingRef} tabIndex={-1} className="text-lg font-semibold text-ink">
          {scope === 'app' ? 'Bridle ran into a problem' : "This page couldn't be shown"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          Something unexpected went wrong in the dashboard. Try again, and if it keeps happening, send the error ID below
          to whoever runs this dashboard.
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          If you were changing your policy, check whether the change went through before making it again.
        </p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-on-accent hover:bg-accent-hover"
      >
        Try again
      </button>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm">
        <span className="text-ink-muted">Error ID</span>
        <code className="select-all rounded bg-paper-muted px-2 py-1 font-mono text-ink">{errorId}</code>
        <button
          type="button"
          onClick={copyId}
          className="rounded-md border border-border px-2.5 py-1 font-medium text-ink hover:bg-paper-muted"
        >
          Copy error ID
        </button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-ink-muted">
        {copyResult === 'copied' && 'Error ID copied.'}
        {copyResult === 'failed' && "Couldn't copy automatically. Select the ID and copy it yourself."}
      </p>
    </div>
  )

  // The shell already provides <main> around a page.
  return scope === 'app' ? <main className="mx-auto max-w-lg px-4 py-24">{card}</main> : card
}
