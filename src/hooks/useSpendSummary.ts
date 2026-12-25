import { useQuery } from '@tanstack/react-query'
import { getSpendSummary } from '../api/transactions'
import { queryKeys } from '../api/queryKeys'
import { usePollingInterval } from './usePollingInterval'

/**
 * "Spent today / remaining" is the number an owner checks most anxiously
 * right after connecting an agent to real spending power — refetch it on the
 * user's configured polling interval while the tab is visible, pausing when
 * hidden and resuming on focus.
 */
export function useSpendSummary() {
  const refetchInterval = usePollingInterval()

  return useQuery({
    queryKey: queryKeys.spendSummary,
    queryFn: getSpendSummary,
    refetchInterval,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 2_000,
  })
}
