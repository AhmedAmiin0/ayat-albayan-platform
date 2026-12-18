import { crmInboxTeamQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { t, type FilterPill } from '@ab/mobile-kit';
import { crmCalls } from '@/inbox/leads/crm/crm-api';
import type { AssignSheetProps } from './AssignSheet.types';

const NONE = 'none';

/** The team (inbox.assign) as one choice each, then «بلا إسناد»; read only while it is open. */
export function useAssignSheet({ open, assignee, onPick }: AssignSheetProps) {
  const team = useQuery({ ...crmInboxTeamQuery(crmCalls), enabled: open });
  const people = (team.data?.people ?? []).map((p): FilterPill<string> => ({
    value: p.id,
    label: p.name,
    count: p.open_count,
  }));
  const choices = [...people, { value: NONE, label: t.crm.inbox.screen.unassign }];
  return {
    choices,
    value: assignee?.id ?? NONE,
    pick: (value: string) => onPick(value === NONE ? null : value),
  };
}
