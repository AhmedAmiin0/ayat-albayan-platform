import { uploadOnce, useMoneySave } from '@ab/client-core';
import type { TeacherPaymentCreate, TeacherPaymentResult } from '@ab/money';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  earningsKey,
  payTeacher,
  uploadTeacherReceipt,
} from '@/features/finance/teacher-earnings/api';

/** The ticked session ids go unparsed, as the API checks them against the teacher's sessions. */
export interface PayInput {
  body: Omit<TeacherPaymentCreate, 'clientRequestId'>;
  file: File | null;
  earningIds: string[] | undefined;
}

interface PayTarget {
  teacherId: string;
  /** All that the teacher was ever paid, as the page read it. */
  paid: number;
}

const targetOf = (teacherId: string) => `teacher-pay ${teacherId}`;

/** One stored receipt per file and payment: a stored file belongs to one payment. */
function useReceiptOnce(teacherId: string) {
  const [stored] = useState(() => new Map<string, ReturnType<typeof uploadOnce<File>>>());
  return async (file: File | null, requestId: string): Promise<string | null> => {
    if (!file) return null;
    const once = stored.get(requestId) ?? uploadOnce<File>();
    stored.set(requestId, once);
    return once(file, () => uploadTeacherReceipt({ teacherId, file }));
  };
}

/** Records what the teacher is paid, once per filled form (rule 8). */
export function usePayTeacher(
  { teacherId, paid }: PayTarget,
  onAnswer: (result: TeacherPaymentResult, sent: PayInput) => void,
) {
  const queryClient = useQueryClient();
  const receiptPath = useReceiptOnce(teacherId);
  const readAgain = () => {
    const queryKey = earningsKey({ kind: 'admin', teacherId });
    void queryClient.invalidateQueries({ queryKey });
  };
  return useMoneySave<PayInput, TeacherPaymentResult>({
    target: targetOf(teacherId),
    standing: paid,
    makeId: () => crypto.randomUUID(),
    save: async ({ body, file, earningIds }, clientRequestId) =>
      payTeacher(teacherId, {
        ...body,
        clientRequestId,
        ...(earningIds ? { earningIds } : {}),
        receiptPath: await receiptPath(file, clientRequestId),
      }),
    effects: { onSuccess: readAgain, onError: readAgain },
    onAnswer,
  });
}

/** A voided payment must not answer the next one, so the app forgets the saves of its teacher. */
export function forgetTeacherPay(client: QueryClient, teacherId: string): void {
  const cache = client.getMutationCache();
  const answered = cache.findAll({
    predicate: ({ options, state }) =>
      options.mutationKey?.at(-1) === targetOf(teacherId) && state.status !== 'pending',
  });
  for (const save of answered) cache.remove(save);
}
