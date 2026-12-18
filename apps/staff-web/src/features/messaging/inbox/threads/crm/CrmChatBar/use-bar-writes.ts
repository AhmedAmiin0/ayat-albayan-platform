import { invalidateKeys } from '@ab/client-core';
import type { CrmInboxMutation } from '@ab/client-core';
import type { CrmInboxState } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { crmWrites } from '@/features/messaging/inbox/threads/crm/crm-inbox-api';

interface BarWrites {
  stateKey: readonly unknown[];
  /** Reads the chat again: after a 409 it names who has it now. */
  refetch: () => unknown;
}

/** The bar's three writes: the answer replaces the state, a refusal keeps its error. */
export function useBarWrites({ stateKey, refetch }: BarWrites) {
  const client = useQueryClient();
  const [failure, setFailure] = useState<unknown>(null);
  const options = <I extends { id: string }>(write: CrmInboxMutation<I, CrmInboxState>) => ({
    mutationFn: write.mutationFn,
    onMutate: () => setFailure(null),
    onSuccess: (state: CrmInboxState) => client.setQueryData(stateKey, state),
    onError: (error: unknown) => {
      setFailure(error);
      refetch();
    },
    onSettled: (_s: unknown, _e: unknown, input: I) =>
      invalidateKeys(client, write.staleKeys(input)),
  });
  const claim = useMutation(options(crmWrites.claim));
  const assign = useMutation(options(crmWrites.assign));
  const status = useMutation(options(crmWrites.status));
  return {
    claim,
    assign,
    status,
    failure,
    busy: claim.isPending || assign.isPending || status.isPending,
  };
}
