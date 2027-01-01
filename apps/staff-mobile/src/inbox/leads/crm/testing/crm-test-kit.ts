import { systemPermissionsOf, type UserRole } from '@ab/catalog';
import { crmInboxKeys } from '@ab/client-core';
import type { CrmInboxNote, CrmInboxRow, CrmInboxState, CrmInboxTeam } from '@ab/shared';
import { aConversationRow } from '@ab/shared/testing';
import type { QueryClient } from '@tanstack/react-query';
import { pathKey } from '@ab/mobile-kit';
import type { MockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, seedPublicConfig } from '@/test/query';
import { crmScope } from '@/inbox/leads/crm/crm-scope';

export const ME = 'a1000000-0000-4000-8000-0000000000aa';
export const CHAT_ID = aConversationRow().build().conversation_id;
export const SERVER_NOW = '2026-12-18T07:00:00.000Z';

interface Signed {
  on?: boolean;
  role?: UserRole;
  /** Defaults to the role's system keys. */
  keys?: readonly string[];
}

/** A client signed in as `role` (its keys, or `keys`), with crm_inbox_enabled `on`. */
export function crmClient({ on = true, role = 'admin', keys }: Signed = {}): QueryClient {
  const client = createTestQueryClient();
  seedPublicConfig(client, { crm_inbox_enabled: on });
  const permissions = keys ?? systemPermissionsOf(role);
  client.setQueryData(pathKey('/auth/me'), { id: ME, role, permissions });
  return client;
}

export const pageOf = (items: CrmInboxRow[]) => ({
  items,
  next_cursor: null,
  server_now: SERVER_NOW,
});

export const stateOf = (patch: Partial<CrmInboxState> = {}): CrmInboxState => ({
  conversation_id: CHAT_ID,
  status: 'pending',
  assignee: null,
  snoozed_until: null,
  viewers: [],
  lead_owner: null,
  ...patch,
});

export const teamOf = (patch: Partial<CrmInboxTeam> = {}): CrmInboxTeam => ({
  people: [],
  unassigned: 0,
  oldest_unanswered_at: null,
  server_now: SERVER_NOW,
  ...patch,
});

interface Answers {
  page?: ReturnType<typeof pageOf>;
  team?: CrmInboxTeam;
  state?: CrmInboxState;
  notes?: CrmInboxNote[];
  /** The conversation of a chat opened outside the list; none by default. */
  linked?: string;
}

const NO_PAGE = { items: [], total: 0, page: 1, pageSize: 25 };
const isLookup = (path: string) => /^\/threads\/[^/]+\/conversation$/.test(path);
const foundOf = (id: string | null = null) => ({ conversation_id: id, server_now: SERVER_NOW });

/** The gated routes' answers; every other read answers an empty page. */
export function answerCrm(api: MockCall, answers: Answers = {}): void {
  api.answer('GET', '/crm/inbox/conversations', answers.page ?? pageOf([]));
  api.answer('GET', '/crm/inbox/team', answers.team ?? teamOf());
  api.answer('GET', `/crm/inbox/conversations/${CHAT_ID}`, answers.state ?? stateOf());
  api.answer('GET', `/crm/inbox/conversations/${CHAT_ID}/notes`, { items: answers.notes ?? [] });
  api.answer('GET', '/chat-lists', []);
  api.onRead(async ({ path }) => (isLookup(path) ? foundOf(answers.linked) : NO_PAGE));
  api.onWrite(async () => undefined);
}

/** Every request to the gated routes. */
export const crmRequests = (api: MockCall) =>
  api.requests().filter((r) => r.path.startsWith('/crm/'));

/** The chats looked up by their thread key, each path once. */
export function crmLookups(api: MockCall): string[] {
  const paths = api.reads().map((r) => r.path);
  return [...new Set(paths.filter(isLookup))];
}

/** What the lookup of a chat answered; undefined until it has. */
export const lookedUp = (client: QueryClient, thread: string) =>
  client.getQueryData(crmInboxKeys.conversation(thread));

/** The chat opened from the gated list (as a row tap does). */
export function openFromList(thread: string): void {
  crmScope.getState().open({ thread, id: CHAT_ID, serverNow: SERVER_NOW });
}
