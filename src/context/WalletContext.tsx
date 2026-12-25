import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { connectWallet, FreighterNotInstalledError, getConnectedWallet, watchWallet } from '../lib/freighter'
import { shortenAddress } from '../lib/format'
import { describeError } from '../lib/userMessage'
import { WalletContext, type WalletContextValue, type WalletStatus } from './walletState'

function isViewerUrl(): boolean {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  return params.get('view') === 'readonly' || params.get('mode') === 'viewer'
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<WalletStatus>(() => (isViewerUrl() ? 'viewer' : 'checking'))
  const [address, setAddress] = useState<string | null>(null)
  const [network, setNetwork] = useState<string | null>(null)
  const [networkPassphrase, setNetworkPassphrase] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [locked, setLocked] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  // Latest address, readable from the watcher callback without re-subscribing.
  const addressRef = useRef<string | null>(null)
  useEffect(() => {
    addressRef.current = address
  }, [address])

  useEffect(() => {
    // In read-only viewer mode, never probe or request access to Freighter.
    if (isViewerUrl()) return
    let cancelled = false
    getConnectedWallet()
      .then((wallet) => {
        if (cancelled) return
        if (wallet) {
          setAddress(wallet.address)
          setNetwork(wallet.network)
          setNetworkPassphrase(wallet.networkPassphrase)
          setStatus('connected')
        } else {
          setStatus('disconnected')
        }
      })
      .catch(() => {
        if (!cancelled) setStatus('disconnected')
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Follow changes made in the Freighter extension while connected, so the
  // network chip and lock state are live rather than whatever was true at
  // connect time. Signing re-checks all of this anyway (src/lib/policyTx.ts).
  const connected = status === 'connected'
  useEffect(() => {
    if (!connected) return
    return watchWallet((change) => {
      if (change.unavailable) {
        setLocked(true)
        return
      }
      setLocked(false)
      setNetwork(change.network)
      setNetworkPassphrase(change.networkPassphrase)
      const previous = addressRef.current
      if (previous && previous !== change.address) {
        setNotice(
          `Freighter switched to a different account (${shortenAddress(change.address)}). This dashboard now uses that account. Policy changes still need the policy owner's signature.`,
        )
      }
      addressRef.current = change.address
      setAddress(change.address)
    })
  }, [connected])

  const connect = useCallback(async () => {
    setStatus('connecting')
    setError(null)
    try {
      const wallet = await connectWallet()
      setAddress(wallet.address)
      setNetwork(wallet.network)
      setNetworkPassphrase(wallet.networkPassphrase)
      setLocked(false)
      setStatus('connected')
    } catch (err) {
      if (err instanceof FreighterNotInstalledError) {
        setStatus('not-installed')
      } else {
        setStatus('disconnected')
        setError(describeError(err))
      }
    }
  }, [])

  const enterViewerMode = useCallback(() => {
    setAddress(null)
    setNetwork(null)
    setNetworkPassphrase(null)
    setError(null)
    setLocked(false)
    setNotice(null)
    setStatus('viewer')
  }, [])

  const disconnect = useCallback(() => {
    // Freighter has no programmatic "revoke" call in freighter-api 6.0.1 —
    // this only clears this app's own session. Fully cutting access requires
    // revoking the site in the Freighter extension itself (surfaced in Settings).
    setAddress(null)
    setNetwork(null)
    setNetworkPassphrase(null)
    setLocked(false)
    setNotice(null)
    setStatus('disconnected')
  }, [])

  const dismissNotice = useCallback(() => setNotice(null), [])

  const isViewer = status === 'viewer'

  const value = useMemo<WalletContextValue>(
    () => ({
      status,
      isViewer,
      address,
      network,
      networkPassphrase,
      error,
      locked,
      notice,
      dismissNotice,
      connect,
      enterViewerMode,
      disconnect,
    }),
    [status, isViewer, address, network, networkPassphrase, error, locked, notice, dismissNotice, connect, enterViewerMode, disconnect],
  )

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}
