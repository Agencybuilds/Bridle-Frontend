/**
 * Public API types for Bridle Backend.
 *
 * Schema-backed models are generated from `openapi/bridle-backend.openapi.json`
 * into `./generated.ts` via `npm run generate:api-types` and verified in CI
 * with `npm run check:api-types`.
 *
 * UNIT CONVENTION: every amount field (`amount`, `total_spent`, `cap`,
 * `remaining`, `approved_amount`, `daily_cap`, `per_call_max`, `spent_today`,
 * `remaining_today`) is in the token's *smallest unit* (e.g. stroops for
 * native XLM), never a decimal display value. Convert with `src/lib/decimal.ts`
 * (`decimal.js`) at the point of display or input — never do naive float math
 * on these directly.
 */

import type { AllowlistEntry, PaymentStatus, PolicyStateWire } from './generated'

export type {
  AcceptOwnershipRequest,
  AddAgentRequest,
  AddAllowlistEntryRequest,
  AllowlistEntry,
  DestinationSpend,
  KillSwitchRequest,
  PaymentStatus,
  PolicyStateWire,
  RejectionDetail,
  RejectionReason,
  RemoveAgentRequest,
  RemoveAllowlistEntryRequest,
  SetDailyCapRequest,
  SetPerCallMaxRequest,
  SpendSummary,
  StatsBucket,
  StatsResponse,
  TransactionOut,
  TransactionPage,
  TransferOwnershipRequest,
  UnsignedTransactionEnvelope,
} from './generated'

export interface TransactionListParams {
  status?: PaymentStatus
  destination?: string
  start_date?: string
  end_date?: string
  limit?: number
  offset?: number
}

export interface StatsParams {
  start_date?: string
  end_date?: string
  bucket?: 'hour' | 'day'
}

// ---------------------------------------------------------------------------
// GET /policy (Bridle Backend 0.2.0+). On the wire (`PolicyStateWire`),
// Bridle Backend sends the four amounts as JSON integers. `src/api/policy.ts`
// parses them directly from the raw JSON text into exact decimal strings so
// large uint64/i128 smallest-unit values never lose precision in JS numbers.
// ---------------------------------------------------------------------------

export interface PolicyState extends Omit<PolicyStateWire, 'daily_cap' | 'per_call_max' | 'spent_today' | 'remaining_today' | 'allowlist'> {
  /** Smallest-unit integer, as a decimal string (matches SetDailyCapRequest's convention). */
  daily_cap: string
  per_call_max: string
  spent_today: string
  /** daily_cap - spent_today. Can be negative if the cap was lowered below today's spend. */
  remaining_today: string
  allowlist: AllowlistEntry[]
}
