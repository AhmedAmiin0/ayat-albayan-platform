import { invalidateKeys, type CrmContactsMutation } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';

/** One contacts write as a mutation: once it settles, the keys it names go stale. */
export function useCrmWrite<I, O>(write: CrmContactsMutation<I, O>) {
  const client = useQueryClient();
  return useMutation<O, Error, I>({
    mutationFn: write.mutationFn,
    onSettled: (_out: unknown, _error: unknown, input: I) =>
      invalidateKeys(client, write.staleKeys(input)),
  });
}
