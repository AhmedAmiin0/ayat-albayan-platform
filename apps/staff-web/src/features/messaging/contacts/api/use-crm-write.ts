import { invalidateKeys, type CrmContactsMutation } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';

/**
 * One contacts write as a mutation: once it settles, the keys it names go stale. `onAnswer` runs
 * before that re-read, so a fresher read is never overwritten by the write's older answer.
 */
export function useCrmWrite<I, O>(
  write: CrmContactsMutation<I, O>,
  options: { onAnswer?: (out: O) => void } = {},
) {
  const client = useQueryClient();
  return useMutation<O, Error, I>({
    mutationFn: write.mutationFn,
    onSuccess: (out: O) => options.onAnswer?.(out),
    onSettled: (_out: unknown, _error: unknown, input: I) =>
      invalidateKeys(client, write.staleKeys(input)),
  });
}
