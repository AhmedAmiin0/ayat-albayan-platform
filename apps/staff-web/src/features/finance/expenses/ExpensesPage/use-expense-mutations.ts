import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MONEY_KEY } from '@/features/finance/subscriptions';
import { confirmDraft, deleteExpense, expenseReceiptUrl } from '@/features/finance/expenses/api';

/** Delete, confirm a draft and open a receipt; `onRemoved` closes the delete dialog first. */
export function useExpenseMutations(onRemoved: () => void) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: MONEY_KEY });
  const remove = useMutation({
    mutationFn: deleteExpense,
    onSuccess: async () => {
      onRemoved();
      await refresh();
    },
  });
  const confirm = useMutation({ mutationFn: confirmDraft, onSuccess: refresh });
  const receipt = useMutation({
    mutationFn: expenseReceiptUrl,
    onSuccess: (r) => void window.open(r.url, '_blank', 'noopener'),
  });
  return { remove, confirm, receipt };
}
