import type { QueryClient } from '@tanstack/react-query';
import { savesKey } from './saves-key';

/**
 * For a payment that is voided or refunded: the sum is then what it was before, so a lost save
 * would seem unanswered and its booking, void by now, would answer the next payment.
 */
export function forgetMoneySaves(client: QueryClient, target: string): void {
  const cache = client.getMutationCache();
  const answered = cache.findAll({
    mutationKey: savesKey(target),
    predicate: ({ state }) => state.status !== 'pending',
  });
  for (const save of answered) cache.remove(save);
}
