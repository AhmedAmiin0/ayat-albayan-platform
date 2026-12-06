import { currentServerNow, expenseCalls, uploadOnce } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call } from '@ab/mobile-kit';
import { expenseBody, type ExpenseDraft } from './expense-draft';
import { uploadExpenseReceipt } from './upload-expense-receipt';
import { expenseKeys } from '@/core/lib/keys';

const calls = expenseCalls(call);

/** The receipt uploads once so a retry after a failed POST does not upload it again. */
export function useAddExpense() {
  const client = useQueryClient();
  const [receiptOnce] = useState(() => uploadOnce<string>());
  return useMutation({
    mutationFn: async (draft: ExpenseDraft) => {
      const { receipt } = draft;
      const path = receipt
        ? await receiptOnce(receipt.uri, () => uploadExpenseReceipt(receipt))
        : null;
      return calls.create(expenseBody(draft, path, currentServerNow()));
    },
    onSuccess: () =>
      Promise.all(expenseKeys.added.map((queryKey) => client.invalidateQueries({ queryKey }))),
  });
}
