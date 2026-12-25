/*
 * AUTO-GENERATED FILE — DO NOT EDIT DIRECTLY.
 *
 * Generated from `openapi/bridle-backend.openapi.json` by `npm run generate:api-types`.
 *
 * MONEY-HANDLING RULE: Every smallest-unit amount field (`amount`, `total_spent`,
 * `cap`, `remaining`, `approved_amount`, `daily_cap`, `per_call_max`, `spent_today`,
 * `remaining_today`) must be converted and calculated with `decimal.js` via
 * `src/lib/decimal.ts` — never use native floating-point arithmetic.
 */
export type PaymentStatus = 'approved' | 'rejected'

export type RejectionReason =
  | 'destination_not_allowlisted'
  | 'per_call_max_exceeded'
  | 'daily_cap_exceeded'
  | 'kill_switch_active'
  | 'chain_authorization_denied'
  | 'upstream_error'

export interface RejectionDetail {
  reason: RejectionReason
  message: string
}

export interface TransactionOut {
  id: string
  /** Stellar address of the registered agent that made this request, when known. */
  agent: string | null
  destination: string
  token: string
  /** Smallest-unit integer amount. Handle with decimal.js (src/lib/decimal.ts) only. */
  amount: number
  status: PaymentStatus
  rejection_reason: RejectionReason | null
  detail: string | null
  payment_tx_hash: string | null
  contract_tx_hash: string | null
  source: 'relay' | 'sync'
  created_at: string
}

export interface TransactionPage {
  items: TransactionOut[]
  total: number
  limit: number
  offset: number
}

export interface SpendSummary {
  period_start: string
  period_end: string
  token: string
  /** Smallest-unit integer amount. Handle with decimal.js (src/lib/decimal.ts) only. */
  total_spent: number
  /** Smallest-unit integer amount. Handle with decimal.js (src/lib/decimal.ts) only. */
  cap: number
  /** Smallest-unit integer amount. Handle with decimal.js (src/lib/decimal.ts) only. */
  remaining: number
}

export interface DestinationSpend {
  destination: string
  /** Smallest-unit integer amount. Handle with decimal.js (src/lib/decimal.ts) only. */
  total_spent: number
  payment_count: number
}

export interface StatsBucket {
  period_start: string
  approved_count: number
  rejected_count: number
  /** Smallest-unit integer amount. Handle with decimal.js (src/lib/decimal.ts) only. */
  approved_amount: number
}

export interface StatsResponse {
  by_destination: DestinationSpend[]
  over_time: StatsBucket[]
}

export interface UnsignedTransactionEnvelope {
  xdr: string
  network_passphrase: string
  description: string
}

export interface SetDailyCapRequest {
  /** Decimal string, smallest unit. Handle with decimal.js (src/lib/decimal.ts) only. */
  daily_cap: string
  owner_public_key: string
}

export interface SetPerCallMaxRequest {
  /** Decimal string, smallest unit. Handle with decimal.js (src/lib/decimal.ts) only. */
  per_call_max: string
  owner_public_key: string
}

export interface AddAllowlistEntryRequest {
  destination: string
  /** Free-form category tag the owner assigns on-chain, e.g. "compute", "data", "api" — this doubles as the human label the owner sees. */
  category: string
  owner_public_key: string
}

export interface RemoveAllowlistEntryRequest {
  destination: string
  owner_public_key: string
}

export interface AddAgentRequest {
  agent: string
  owner_public_key: string
}

export interface RemoveAgentRequest {
  /** The contract itself refuses this if `agent` is the last remaining registered agent. */
  agent: string
  owner_public_key: string
}

export interface KillSwitchRequest {
  active: boolean
  owner_public_key: string
}

export interface TransferOwnershipRequest {
  new_owner: string
  owner_public_key: string
}

export interface AcceptOwnershipRequest {
  pending_owner_public_key: string
}

export interface AllowlistEntry {
  destination: string
  /** On-chain free-form category tag — doubles as the display label. */
  category: string
}

/** Raw GET /policy response from Bridle Backend 0.2.0+. Amounts arrive as JSON integers and are parsed into exact decimal strings in PolicyState by src/api/policy.ts. */
export interface PolicyStateWire {
  owner: string
  agents: string[]
  token: string
  /** Smallest-unit integer on the wire; parsed into an exact decimal string in PolicyState. (Money field: handle with decimal.js only.) */
  daily_cap: number
  /** Smallest-unit integer on the wire; parsed into an exact decimal string in PolicyState. (Money field: handle with decimal.js only.) */
  per_call_max: number
  /** Smallest-unit integer on the wire; parsed into an exact decimal string in PolicyState. (Money field: handle with decimal.js only.) */
  spent_today: number
  /** Smallest-unit integer on the wire; parsed into an exact decimal string in PolicyState. Can be negative if the cap was lowered below today's spend. (Money field: handle with decimal.js only.) */
  remaining_today: number
  kill_switch_active: boolean
  allowlist: AllowlistEntry[]
  /** 0.2+: start (00:00 UTC) of the day spent_today covers. */
  period_start?: string
  /** 0.2+: when Bridle Backend read these values from the chain. */
  fetched_at?: string
}
