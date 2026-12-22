import { crmInboxCalls, crmInboxTeamQuery } from '@ab/client-core';
import type { CrmInboxPerson } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { call, meQuery, usePermissions } from '@ab/web-kit';
import { useCrmInboxOn } from '@/features/messaging/inbox';

const inboxCalls = crmInboxCalls(call);

/**
 * Who a contact can be given to: the team (GET /crm/inbox/team, inbox.assign, only while the
 * inbox section is on) and the viewer. With the inbox off only 'me' and 'nobody' remain.
 */
export function useContactsPeople(): { people: readonly CrmInboxPerson[]; me: string | null } {
  const { can } = usePermissions();
  const inboxOn = useCrmInboxOn();
  const me = useQuery(meQuery).data?.id ?? null;
  const team = useQuery({
    ...crmInboxTeamQuery(inboxCalls),
    enabled: inboxOn && can('inbox.assign'),
  });
  const people = (team.data?.people ?? []).map(({ id, name }) => ({ id, name }));
  return { people, me };
}
