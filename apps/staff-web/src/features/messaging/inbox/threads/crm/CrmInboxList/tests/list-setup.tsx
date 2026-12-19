import type { Permission } from '@ab/catalog';
import type { StaffTree } from '@ab/client-core';
import type { CrmInboxPage, CrmInboxRow, CrmInboxTeam } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import { CrmInboxList } from '@/features/messaging/inbox/threads/crm/CrmInboxList';
import { renderCrm } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';

export const NOW = '2026-12-18T08:00:00.000Z';

export const page = (items: CrmInboxRow[]): CrmInboxPage => ({
  items,
  next_cursor: null,
  server_now: NOW,
});

export const TODAY = 'today-list';

interface Show {
  api: MockCall;
  role: StaffTree;
  keys?: Permission[];
  rows?: CrmInboxRow[];
  team?: CrmInboxTeam;
  /** The first page's cursor to the next. */
  next?: string;
}

/** The gated list on its own, answering the list (and the team) as given. */
export function showList({ api, role, keys = [], rows = [], team, next }: Show) {
  api.answer('GET', '/crm/inbox/conversations', { ...page(rows), next_cursor: next ?? null });
  if (team) api.answer('GET', '/crm/inbox/team', team);
  return renderCrm(<CrmInboxList search={{ page: 1 }} today={<p>{TODAY}</p>} />, { role, keys });
}

/** The list reads the API saw, each as its query string. */
export const listReads = (api: MockCall): string[] =>
  api
    .reads()
    .map((r) => r.path)
    .filter((p) => p.startsWith('/crm/inbox/conversations'));
