import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSubscription, MONEY_KEY } from '@/features/finance/subscriptions/api';

export function useCreateSave(onSaved: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSubscription,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: MONEY_KEY });
      onSaved();
    },
  });
}
