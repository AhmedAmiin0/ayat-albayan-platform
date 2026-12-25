import { contactAutomationsQuery, useAutomationWrite } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { automationErrorText } from '@/inbox/leads/automations/automation-words';
import { automationCalls, automationWrites } from '@/inbox/leads/automations/automations-api';
import { useAutomationsAccess } from '@/inbox/leads/automations/use-automations-access';
import type { StopAutomationsRowProps } from './StopAutomationsRow.types';

/** Nothing is asked while the section is off or without inbox.send. */
export function useStopAutomationsRow({ contactId }: StopAutomationsRowProps) {
  const access = useAutomationsAccess();
  const open = useQuery({
    ...contactAutomationsQuery(automationCalls, contactId),
    enabled: access.send,
  });
  const stop = useAutomationWrite(automationWrites.contactStop);
  return {
    shown: access.send && (open.data?.open === true || stop.isSuccess),
    stop: () => stop.mutate(contactId),
    busy: stop.isPending,
    done: stop.isSuccess,
    error: automationErrorText(stop.error),
  };
}
