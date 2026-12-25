import { type QueryClient, useQuery } from '@tanstack/react-query'
import { getPolicyState } from '../api/policy'
import { queryKeys } from '../api/queryKeys'

/**
 * Current policy snapshot (cap, per-call max, allowlist, agents,
 * kill-switch state) from GET /policy (Bridle Backend 0.2.0+). See
 * src/api/policy.ts for why the result carries `available: false`
 * instead of throwing when an older backend answers 404.
 */
export function usePolicyState({ refetchInterval }: { refetchInterval?: number | false } = {}) {
  return useQuery({
    queryKey: queryKeys.policy,
    queryFn: () => getPolicyState(),
    staleTime: 10_000,
    refetchInterval,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  })
}

/**
 * After the owner's change lands on chain, re-read policy with ?fresh=true
 * so the screen shows the new value instead of Bridle Backend's cached
 * one. If that read fails, fall back to a normal refetch; the write itself
 * already succeeded, so this never turns into an error for the owner.
 */
export async function refreshPolicyAfterWrite(queryClient: QueryClient): Promise<void> {
  void queryClient.invalidateQueries({ queryKey: queryKeys.spendSummary })
  try {
    await queryClient.fetchQuery({ queryKey: queryKeys.policy, queryFn: () => getPolicyState({ fresh: true }), staleTime: 0 })
  } catch {
    void queryClient.invalidateQueries({ queryKey: queryKeys.policy })
  }
}
