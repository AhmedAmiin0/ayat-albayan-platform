import { useMutation, useQueryClient } from '@tanstack/react-query';
import { moneyKeys } from '@/features/finance/keys';
import { createSubscription, MONEY_KEY } from '@/features/finance/subscriptions/api';
import { priceChangedQuote } from './price-changed';

/**
 * POST /subscriptions. A `price_changed` refusal also refreshes the package quotes, so the form's
 * preview shows the newest price while the admin confirms it (docs/71 Part 4).
 */
export function useSaveSubscription(onSaved: () => void) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: createSubscription,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: MONEY_KEY });
      onSaved();
    },
    onError: (error) =>
      priceChangedQuote(error) && queryClient.invalidateQueries({ queryKey: moneyKeys.quotes() }),
  });
  const changed = priceChangedQuote(save.error);
  return { save, changed, failure: save.isError && changed === null };
}
