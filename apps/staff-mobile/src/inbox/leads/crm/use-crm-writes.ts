import {
  crmInboxKeys,
  type CrmInboxMutation,
  type CrmInboxTarget,
  currentServerNow,
  invalidateKeys,
  snoozeEnd,
  type SnoozePreset,
} from '@ab/client-core';
import type { CrmInboxState } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { crmWrites } from './crm-api';
import { writeErrorText } from './crm-words';

/** One write: its stale keys re-read once it settles, a refusal in words. */
function useWrite<I extends CrmInboxTarget, O>(
  write: CrmInboxMutation<I, O>,
  onFail: (error: unknown, input: I) => Promise<void>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: write.mutationFn,
    onSuccess: (_answer, input) => invalidateKeys(client, write.staleKeys(input)),
    onError: onFail,
  });
}

/**
 * Claim, assign and status of one chat. A refused write re-reads what it touched first, so a lost
 * claim (409) names whoever took the chat.
 */
export function useCrmWrites(id: string) {
  const client = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const fail = async (cause: unknown, input: CrmInboxTarget) => {
    await invalidateKeys(client, crmWrites.claim.staleKeys(input));
    const now = client.getQueryData<CrmInboxState>(crmInboxKeys.state(input.id));
    setError(writeErrorText(cause, now?.assignee ?? null));
  };
  const claim = useWrite(crmWrites.claim, fail);
  const assign = useWrite(crmWrites.assign, fail);
  const status = useWrite(crmWrites.status, fail);
  const fresh = (run: () => void) => {
    setError(null);
    run();
  };
  return {
    error,
    busy: claim.isPending || assign.isPending || status.isPending,
    claim: () => fresh(() => claim.mutate({ id })),
    assign: (profile_id: string | null) => fresh(() => assign.mutate({ id, profile_id })),
    close: () => fresh(() => status.mutate({ id, change: { action: 'close' } })),
    reopen: () => fresh(() => status.mutate({ id, change: { action: 'reopen' } })),
    snooze: (preset: SnoozePreset) =>
      fresh(() => {
        const until = snoozeEnd(currentServerNow().toISOString(), preset);
        status.mutate({ id, change: { action: 'snooze', until } });
      }),
  };
}
