import { crmInboxTeamQuery } from '@ab/client-core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import {
  crmCalls,
  crmWrites,
  invalidateAll,
} from '@/features/messaging/inbox/threads/crm/crm-inbox-api';
import { useCrmViewer } from '@/features/messaging/inbox/threads/crm/use-crm-viewer';

/** Taking new chats is on until switched off (profiles.inbox_available defaults to true). */
export function useAvailabilityToggle() {
  const client = useQueryClient();
  const viewer = useCrmViewer();
  const team = useQuery({ ...crmInboxTeamQuery(crmCalls), enabled: viewer.can('inbox.assign') });
  const mine = team.data?.people.find((p) => p.id === viewer.id);
  const save = useMutation({
    mutationFn: crmWrites.availability.mutationFn,
    onSettled: (_answer, _error, body) =>
      invalidateAll(client, crmWrites.availability.staleKeys(body)),
  });
  return {
    labelId: useId(),
    checked: save.data?.available ?? mine?.available ?? true,
    busy: save.isPending,
    set: (available: boolean) => save.mutate({ available }),
  };
}
