import { uploadOnce } from '@ab/client-core';
import type { TeacherPaymentCreate } from '@ab/money';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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

/** One clientRequestId per dialog and one upload per file, so a lost reply never pays twice. */
export function usePayTeacher(teacherId: string, onSaved: (replayed: boolean) => void) {
  const queryClient = useQueryClient();
  const scope: Scope = { kind: 'admin', teacherId };
  const [requestId] = useState(() => crypto.randomUUID());
  const [receiptOnce] = useState(() => uploadOnce<File>());

  const receiptPath = (file: File | null): Promise<string | null> =>
    file
      ? receiptOnce(file, () => uploadTeacherReceipt({ teacherId, file }))
      : Promise.resolve(null);

  const save = useMutation({
    mutationFn: async ({ body, file, earningIds }: PayInput) =>
      payTeacher(teacherId, {
        ...body,
        ...(earningIds ? { earningIds } : {}),
        receiptPath: await receiptPath(file),
      }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: earningsKey(scope) });
      onSaved(result.replayed);
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: earningsKey(scope) }),
  });
  return { save, requestId };
}
