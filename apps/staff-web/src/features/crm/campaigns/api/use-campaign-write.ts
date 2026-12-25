import { invalidateKeys, type BroadcastMutation } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';

/** One campaign write as a mutation: once it settles, the keys it names go stale. */
export function useCampaignWrite<I, O>(write: BroadcastMutation<I, O>) {
  const client = useQueryClient();
  return useMutation<O, Error, I>({
    mutationFn: write.mutationFn,
    onSettled: (_out: unknown, _error: unknown, input: I) =>
      invalidateKeys(client, write.staleKeys(input)),
  });
}
