import { uploadOnce } from '@ab/client-core';
import { type MoneySaveOptions, useMoneySave } from '@ab/client-core/money-save';
import type { TeacherPaymentCreate, TeacherPaymentResult } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  earningsKey,
  payTeacher,
  uploadTeacherReceipt,
} from '@/features/finance/teacher-earnings/api';
import { staleAfterWrite } from '@/lib/query';
import type { PayValues } from './PayDialog/PayDialog.types';

/** The ticked session ids go unparsed, as the API checks them against the teacher's sessions. */
export interface PayInput {
  body: Omit<TeacherPaymentCreate, 'clientRequestId'>;
  /** The form as it was sent, its receipt included. */
  values: PayValues;
  earningIds: string[] | undefined;
}

interface PayTarget {
  teacherId: string;
  /** All that the teacher was ever paid, as the page read it. */
  paid: number;
}

export const payTarget = (teacherId: string): string => `teacher-pay ${teacherId}`;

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
  told: Pick<MoneySaveOptions<PayInput, TeacherPaymentResult>, 'fits' | 'mayBeThis' | 'onAnswer'>,
) {
  const queryClient = useQueryClient();
  const receiptPath = useReceiptOnce(teacherId);
  const readAgain = () =>
    void staleAfterWrite(queryClient, earningsKey({ kind: 'admin', teacherId }));
  return useMoneySave<PayInput, TeacherPaymentResult>({
    target: payTarget(teacherId),
    standing: paid,
    makeId: () => crypto.randomUUID(),
    save: async ({ body, values, earningIds }, clientRequestId, inDoubt) =>
      payTeacher(teacherId, {
        ...body,
        clientRequestId,
        ...(earningIds ? { earningIds } : {}),
        ...(inDoubt ? { inDoubt } : {}),
        receiptPath: await receiptPath(values.file, clientRequestId),
      }),
    effects: { onSuccess: readAgain, onError: readAgain },
    replayed: ({ replayed }) => replayed,
    ...told,
  });
}
