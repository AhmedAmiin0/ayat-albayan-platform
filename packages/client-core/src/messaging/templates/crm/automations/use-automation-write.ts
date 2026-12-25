import { invalidateKeys } from '../inbox/glue';
import type { AutomationsMutation } from './automations-api.types';
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query';

/** One automations write as a mutation; once it settles, the keys it names go stale. */
export function useAutomationWrite<I, O>(
  write: AutomationsMutation<I, O>,
): UseMutationResult<O, Error, I> {
  const client = useQueryClient();
  return useMutation<O, Error, I>({
    mutationFn: write.mutationFn,
    onSettled: (_out: unknown, _error: unknown, input: I) =>
      invalidateKeys(client, write.staleKeys(input)),
  });
}
