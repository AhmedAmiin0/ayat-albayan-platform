import { PRICE_CHANGE_KEYS } from '@ab/client-core';
import { useQueryClient } from '@tanstack/react-query';
import { moneyKeys } from '@/features/finance/keys';

/**
 * After a publish or a plan change: the versions, the plans, every calculator price and every
 * package quote a form holds are read again, so no screen keeps showing the old prices.
 */
export function usePriceChange() {
  const queryClient = useQueryClient();
  const stale = [...PRICE_CHANGE_KEYS, moneyKeys.quotes()];
  return () => Promise.all(stale.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}
