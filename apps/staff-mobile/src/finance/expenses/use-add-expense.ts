import { currentServerNow, expenseCalls, pendingRequestId, uploadOnce } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { call } from '@ab/mobile-kit';
import { expenseBody, type ExpenseDraft } from './expense-draft';
import { uploadExpenseReceipt } from './upload-expense-receipt';
import { requestId } from '@/core/lib/http/request-id';
import { expenseKeys } from '@/core/lib/keys';

const calls = expenseCalls(call);

/**
 * The receipt uploads once and one clientRequestId goes with every retry of the same form (rule
 * 8), so a save whose answer was lost records one expense, not two. A changed form (a corrected
 * amount) or the next expense gets a new id, so the API never replays the first one for it.
 */
export function useAddExpense() {
  const client = useQueryClient();
  const [receiptOnce] = useState(() => uploadOnce<string>());
  const [request] = useState(() => pendingRequestId(requestId));
  const sent = useRef('');
  return useMutation({
    mutationFn: async (draft: ExpenseDraft) => {
      const { receipt } = draft;
      const path = receipt
        ? await receiptOnce(receipt.uri, () => uploadExpenseReceipt(receipt))
        : null;
      const body = expenseBody(draft, path, currentServerNow());
      const key = JSON.stringify(body);
      if (key !== sent.current) request.settle();
      sent.current = key;
      return calls.create({ ...body, clientRequestId: request.current() });
    },
    onSuccess: () => {
      request.settle();
      return Promise.all(
        expenseKeys.added.map((queryKey) => client.invalidateQueries({ queryKey })),
      );
    },
  });
}
