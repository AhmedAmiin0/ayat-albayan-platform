import { uploadOnce } from '@ab/client-core';
import type { TeacherPaymentCreate } from '@ab/money';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { forgetRequestId, requestIdOf } from '@/features/finance/payments';
import {
  earningsKey,
  payTeacher,
  uploadTeacherReceipt,
  type Scope,
} from '@/features/finance/teacher-earnings/api';

/** The ticked session ids go unparsed, as the API checks them against the teacher's sessions. */
export interface PayInput {
  body: TeacherPaymentCreate;
  file: File | null;
  earningIds: string[] | undefined;
}

interface PayTarget {
  teacherId: string;
  /** All that the teacher was owed when the dialog opened. */
  outstanding: number;
}

/** One clientRequestId per balance and one upload per file, so a lost reply never pays twice. */
export function usePayTeacher(target: PayTarget, onSaved: (replayed: boolean) => void) {
  const { teacherId, outstanding } = target;
  const queryClient = useQueryClient();
  const scope: Scope = { kind: 'admin', teacherId };
  const [requestId] = useState(() => requestIdOf(teacherId, String(outstanding)));
  const [receiptOnce] = useState(() => uploadOnce<File>());

  const receiptPath = (file: File | null): Promise<string | null> =>
    file
      ? receiptOnce(file, () => uploadTeacherReceipt({ teacherId, file }))
      : Promise.resolve(null);

  const save = useMutation({
    // Offline it fails at once and says so; paused, it would hold the dialog without a word.
    networkMode: 'always',
    mutationFn: async ({ body, file, earningIds }: PayInput) =>
      payTeacher(teacherId, {
        ...body,
        ...(earningIds ? { earningIds } : {}),
        receiptPath: await receiptPath(file),
      }),
    // Not awaited: the answer frees the dialog, however long the money is read again.
    onSuccess: (result) => {
      forgetRequestId(teacherId, requestId);
      void queryClient.invalidateQueries({ queryKey: earningsKey(scope) });
      onSaved(result.replayed);
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: earningsKey(scope) }),
  });
  return { save, requestId };
}
