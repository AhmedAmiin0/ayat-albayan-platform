import { invalidateKeys } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { myPaperWrites } from '@/account/staff/staff-api';
import type { PaperSending } from './MyPapersScreen.types';

const { add } = myPaperWrites;

/** The paper on its way. It belongs to the screen, so no form that closes takes its end along. */
export function usePaperSending(onSent: () => void): PaperSending {
  const client = useQueryClient();
  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: add.mutationFn,
    onSuccess: onSent,
    // Also after a failure: without an answer the paper may be there already.
    onSettled: () => invalidateKeys(client, add.staleKeys()),
  });
  return { send: mutate, reset, isPending, error };
}
