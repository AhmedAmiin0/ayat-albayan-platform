import { invalidateKeys, type StaleWrite } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';

/**
 * One write of the staff module: `onAnswer` runs first, then the reads it names go stale, whether
 * it was saved or refused, so what somebody else changed meanwhile is read again.
 */
export function useHrWrite<I, O>(write: StaleWrite<I, O>, onAnswer?: (out: O) => void) {
  const client = useQueryClient();
  return useMutation<O, Error, I>({
    mutationFn: write.mutationFn,
    onSuccess: (out) => onAnswer?.(out),
    onSettled: () => invalidateKeys(client, write.staleKeys()),
  });
}
