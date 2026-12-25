import { automationsListQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { backWithin } from '@/core/nav/back-within';
import { automationCalls } from '@/inbox/leads/automations/automations-api';
import { useAutomationsAccess } from '@/inbox/leads/automations/use-automations-access';

/** Nothing is asked while the section is off or without automation.manage. */
export function useAutomationsScreen() {
  const access = useAutomationsAccess();
  const list = useQuery({ ...automationsListQuery(automationCalls), enabled: access.manage });
  const rows = list.data?.items ?? [];
  return {
    allowed: access.manage,
    offText: access.offText,
    loading: list.isPending,
    back: () => backWithin('/more'),
    rows,
    failed: list.isError,
    retry: () => void list.refetch(),
    empty: list.isSuccess && rows.length === 0,
  };
}
