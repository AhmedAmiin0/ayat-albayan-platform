import { crmInboxTeamQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { crmCalls } from '@/features/messaging/inbox/threads/crm/crm-inbox-api';
import { oldestText } from '@/features/messaging/inbox/threads/crm/crm-words';
import type { TeamNowProps } from './TeamNow.types';

const S = t.crm.inbox.screen;

const presenceOf = (online: boolean) =>
  online ? { dot: 'bg-ok', presence: S.online } : { dot: 'bg-ink-3', presence: S.away };

/** The admin's strip: each person's open chats and presence, the queue and its oldest wait. */
export function useTeamNow({ assignee, onPerson }: TeamNowProps) {
  const team = useQuery(crmInboxTeamQuery(crmCalls));
  const data = team.data;
  const people = (data?.people ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    count: p.open_count,
    on: assignee === p.id,
    ...presenceOf(p.online),
  }));
  return {
    people,
    all: assignee === undefined,
    unassigned: data?.unassigned ?? 0,
    oldest: oldestText(data),
    pickAll: () => onPerson(null),
    pick: onPerson,
  };
}
