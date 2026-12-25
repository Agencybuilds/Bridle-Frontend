import { createContext, useContext } from 'react'

export type WalletStatus = 'checking' | 'disconnected' | 'connecting' | 'connected' | 'viewer' | 'not-installed'

export interface WalletContextValue {
  status: WalletStatus
  /** True when browsing in read-only share/viewer mode without a wallet. */
  isViewer: boolean
  address: string | null
  network: string | null
  networkPassphrase: string | null
  /** Plain-language reason the last connect attempt failed. */
  error: string | null
  /** Freighter is connected but currently returns no account (locked, or this site's access was revoked). */
  locked: boolean
  /** Plain-language notice about a change made in Freighter mid-session (e.g. a different account). */
  notice: string | null
  dismissNotice: () => void
  connect: () => Promise<void>
  enterViewerMode: () => void
  disconnect: () => void
}

export const WalletContext = createContext<WalletContextValue | null>(null)

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext)
  if (!ctx) throw new Error('useWallet must be used within a WalletProvider')
  return ctx
}

/** Like useWallet, but null outside a provider (for shared components that also render in isolation). */
export function useOptionalWallet(): WalletContextValue | null {
  return useContext(WalletContext)
}
