import type { Permission } from '@ab/catalog';
import { crmInboxKeys, type StaffTree } from '@ab/client-core';
import type { CrmInboxPreviewRole, CrmInboxState, CrmInboxTeamPerson } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import type { QueryClient } from '@tanstack/react-query';
import { CrmChatBar } from '@/features/messaging/inbox/threads/crm/CrmChatBar';
import { ME, renderCrm } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';

export const ID = 'c1000000-0000-4000-8000-000000000001';
export const PHONE = '+966598917071';
export const NOW = '2026-12-18T08:00:00.000Z';
export const STATE_PATH = `/crm/inbox/conversations/${ID}`;
export const HIND = { id: 'b1000000-0000-4000-8000-000000000003', name: 'Hind' };
export const SALMA = { id: 'b1000000-0000-4000-8000-000000000004', name: 'Salma' };

export const aState = (patch: Partial<CrmInboxState> = {}): CrmInboxState => ({
  conversation_id: ID,
  status: 'pending',
  assignee: null,
  snoozed_until: null,
  viewers: [],
  lead_owner: null,
  ...patch,
});

interface Show {
  api: MockCall;
  state: CrmInboxState;
  role?: StaffTree;
  keys: Permission[];
  preview?: CrmInboxPreviewRole;
  /** False: the chat was opened outside the gated list, and looked up as `linked`. */
  opened?: boolean;
  linked?: string;
  people?: CrmInboxTeamPerson[];
}

const LOOKUP = `/threads/${encodeURIComponent(PHONE)}/conversation`;

/** The bar of a chat opened from the gated list, as the given person. */
export function showBar(show: Show) {
  const { api, state, role = 'admin', keys, preview, opened = true, people = [] } = show;
  api.answer('GET', STATE_PATH, state);
  api.answer('GET', LOOKUP, { conversation_id: show.linked ?? null, server_now: NOW });
  api.answer('GET', '/crm/inbox/team', {
    people,
    unassigned: 0,
    oldest_unanswered_at: null,
    server_now: NOW,
  });
  const chat = { thread: PHONE, id: ID, serverNow: NOW };
  const scope = { preview, opened: opened ? chat : null };
  return renderCrm(<CrmChatBar phone={PHONE} />, { role, keys, scope });
}

/** What the lookup answered; undefined until it has. */
export const lookedUp = (client: QueryClient) =>
  client.getQueryData(crmInboxKeys.conversation(PHONE));

export const writesTo = (api: MockCall, tail: string) =>
  api.writes().filter((w) => w.path === `${STATE_PATH}/${tail}`);

export { ME };

/** Every write answers `next`, and the chat reads as `next` from then on (as the server would). */
export function writesAnswer(api: MockCall, next: CrmInboxState): void {
  api.onWrite(() => {
    api.answer('GET', STATE_PATH, next);
    return next;
  });
}
