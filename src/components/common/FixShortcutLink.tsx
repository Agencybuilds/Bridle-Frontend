import { Link } from 'react-router-dom'
import type { TransactionOut } from '../../api/types'
import { useOptionalWallet } from '../../context/walletState'
import { fixShortcutFor } from '../../lib/blockedFix'

/** "Raise daily cap →" and friends. Opens the Policy screen with the change filled in; the owner still signs it. Hidden in read-only viewer mode. */
export function FixShortcutLink({ transaction, className = '' }: { transaction: TransactionOut; className?: string }) {
  const wallet = useOptionalWallet()
  if (wallet?.isViewer) return null
  const shortcut = fixShortcutFor(transaction)
  if (!shortcut) return null
  return (
    <Link to={shortcut.to} className={`font-medium text-accent hover:text-accent-hover ${className}`}>
      {shortcut.label} →
    </Link>
  )
}
