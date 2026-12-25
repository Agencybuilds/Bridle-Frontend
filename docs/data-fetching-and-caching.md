# Data fetching and caching

The app uses TanStack Query for server data. Query keys are defined in
[`src/api/queryKeys.ts`](../src/api/queryKeys.ts) and are the canonical
identities for cached queries. Keep key construction there so query hooks,
refetches, and invalidations refer to the same cache entries.

## Query keys

| Key | Cache identity |
| --- | --- |
| `queryKeys.policy` | The current policy snapshot from `GET /policy`. |
| `queryKeys.spendSummary` | The current spend summary. |
| `queryKeys.transactions(params)` | A transaction page for the supplied filters and pagination. |
| `queryKeys.transaction(id)` | The transaction detail for the supplied ID. |
| `queryKeys.stats(params)` | Transaction statistics for the supplied date range and bucket. |

Keys are readonly tuples (`as const`). Transaction-list and stats parameters
are included in their keys, so different filters or pagination settings have
separate cache entries. Pass the same params to the query function and its
key. TanStack Query matches keys by prefix when invalidating: `policy` and
`spendSummary` are top-level keys, while all transaction-related keys share
the `transactions` prefix.

## What a policy change invalidates

After a signed policy transaction succeeds, `useSignAndSubmitPolicyTx`
calls `refreshPolicyAfterWrite` in `src/hooks/usePolicy.ts`. The onboarding
flow calls the same helper after its full sequence of policy steps completes.
The helper:

1. Invalidates `queryKeys.spendSummary`. This marks it stale and lets TanStack
   Query refetch it for active observers; this invalidation is not awaited.
2. Fetches `queryKeys.policy` immediately with `?fresh=true` and `staleTime: 0`,
   asking the backend to bypass its short policy cache.
3. If that fresh policy read fails, invalidates `queryKeys.policy` as a
   fallback so active observers can refetch it normally.

This refresh does not invalidate transaction-list, transaction-detail, or
stats queries. A failed policy write does not run the single-transaction
mutation's success handler.

## Example

Include the parameters in both the key and the request, then invalidate the
same filtered page when it needs to be refreshed:

```ts
const params = { status: 'approved' as const, limit: 20 }

const transactions = useQuery({
  queryKey: queryKeys.transactions(params),
  queryFn: () => listTransactions(params),
})

await queryClient.invalidateQueries({
  queryKey: queryKeys.transactions(params),
})
```
