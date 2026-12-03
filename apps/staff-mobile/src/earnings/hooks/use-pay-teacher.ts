import { pendingRequestId, teacherEarningCalls, uploadOnce } from '@ab/client-core';
import { teacherPaymentCreateSchema } from '@ab/money';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import type { PayInput } from '@/earnings/lib/pay-draft';
import { uploadTeacherReceipt } from './upload-receipt';
import { earningsKeys } from '@/core/lib/keys';

const calls = teacherEarningCalls(call);
/** The form lists the manual methods only; the platform's card is never a teacher payment. */
const manualMethod = teacherPaymentCreateSchema.shape.method;

/**
 * Records a teacher payment: the receipt goes up first (once, a retry after a failed POST does not
 * upload it again), then the payment with this form's clientRequestId, re-sent until the API
 * answers: a retry after a lost reply returns the payment already recorded (rule 8).
 */
export function usePayTeacher(teacherId: string) {
  const client = useQueryClient();
  const [receiptOnce] = useState(() => uploadOnce<string>());
  const [request] = useState(() => pendingRequestId(requestId));

  async function receiptPath(input: PayInput): Promise<string | null> {
    const { receipt } = input;
    return receipt
      ? receiptOnce(receipt.uri, () => uploadTeacherReceipt(teacherId, receipt))
      : null;
  }

  return useMutation({
    mutationKey: ['teacher-earnings', teacherId, 'pay'],
    mutationFn: async (input: PayInput) => {
      const receiptPathValue = await receiptPath(input);
      return calls.record(teacherId, {
        clientRequestId: request.current(),
        amount: input.amount,
        method: manualMethod.parse(input.method),
        paidAt: input.paidAt,
        ...(input.earningIds ? { earningIds: input.earningIds } : {}),
        ...(receiptPathValue ? { receiptPath: receiptPathValue } : {}),
      });
    },
    onSuccess: () => request.settle(),
    onSettled: () => void client.invalidateQueries({ queryKey: earningsKeys.ofTeacher(teacherId) }),
  });
}
