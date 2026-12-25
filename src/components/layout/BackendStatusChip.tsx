import { useEffect, useState } from 'react'
import { DEMO_MODE } from '../../demo/demoMode'

const BASE_URL = (import.meta.env.VITE_BRIDLE_API_URL ?? 'http://localhost:8000').replace(/\/+$/, '')
/** How often to re-check GET /ready. Long enough to stay quiet; short enough that a down backend is noticed. */
const POLL_MS = 30_000

type BackendStatus = 'checking' | 'ready' | 'unavailable'

/**
 * Always-visible statement of whether Bridle Backend answers GET /ready.
 * Polls on a 30s interval. Demo builds never hit the network, so they
 * report ready without a request.
 */
export function BackendStatusChip() {
  const [status, setStatus] = useState<BackendStatus>(DEMO_MODE ? 'ready' : 'checking')

  useEffect(() => {
    if (DEMO_MODE) return

    let cancelled = false

    async function check() {
      try {
        const res = await fetch(`${BASE_URL}/ready`)
        if (!cancelled) setStatus(res.ok ? 'ready' : 'unavailable')
      } catch {
        if (!cancelled) setStatus('unavailable')
      }
    }

    void check()
    const id = window.setInterval(() => void check(), POLL_MS)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [])

  const label =
    status === 'ready' ? 'Backend ready' : status === 'unavailable' ? 'Backend unavailable' : 'Checking backend'

  const tone =
    status === 'ready'
      ? 'border-healthy bg-healthy-soft text-healthy'
      : status === 'unavailable'
        ? 'border-blocked bg-blocked-soft text-blocked'
        : 'border-border bg-paper-muted text-ink-muted'

  return (
    <span role="status" aria-live="polite" className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}>
      {label}
    </span>
  )
}
