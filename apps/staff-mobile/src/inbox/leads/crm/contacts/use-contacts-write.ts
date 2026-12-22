import { type CrmContactsMutation, invalidateKeys } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';

/** One contacts write: once it lands, the reads it names go stale (and the Realtime map agrees). */
export function useContactsWrite<I, O>(
  write: CrmContactsMutation<I, O>,
  onDone?: (answer: O, input: I) => void,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: write.mutationFn,
    onSuccess: async (answer: O, input: I) => {
      onDone?.(answer, input);
      await invalidateKeys(client, write.staleKeys(input));
    },
  });
}
