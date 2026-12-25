import { useAutomationWrite } from '@ab/client-core';
import { contactAutomationsQuery } from '@ab/client-core';
import { usePermissions } from '@ab/web-kit';
import { useQuery } from '@tanstack/react-query';
import {
  automationCalls,
  automationErrorText,
  automationWrites,
  useAutomationsOn,
} from '@/features/crm/automations/api';
import type { StopAutomationsProps } from './StopAutomations.types';

/** Nothing is asked while the section is off or without inbox.send. */
export function useStopAutomations({ contactId }: StopAutomationsProps) {
  const { can } = usePermissions();
  const on = useAutomationsOn() && can('inbox.send');
  const open = useQuery({ ...contactAutomationsQuery(automationCalls, contactId), enabled: on });
  const stop = useAutomationWrite(automationWrites.contactStop);
  return {
    shown: on && (open.data?.open === true || stop.isSuccess),
    stop: () => stop.mutate(contactId),
    busy: stop.isPending,
    done: stop.isSuccess,
    error: automationErrorText(stop.error),
  };
}
