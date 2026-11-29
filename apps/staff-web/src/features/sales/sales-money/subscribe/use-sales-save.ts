import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { SalesMoneySubscriptionView } from '@ab/shared';
import { createSalesSubscription, refreshAfterSalesWrite } from '@/features/sales/sales-money/api';

/** The bank-transfer save; on success the sales reads refresh and the flow continues. */
export function useSalesSave(onSaved: (sub: SalesMoneySubscriptionView) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSalesSubscription,
    onSuccess: async (sub) => {
      await refreshAfterSalesWrite(queryClient);
      onSaved(sub);
    },
  });
}
