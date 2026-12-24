import type { CrmInboxNotes, CrmInboxState, CrmInboxTeam } from '@ab/shared';
import { crmInboxKeys } from './crm-inbox.keys';
import type {
  CrmInboxCalls,
  CrmInboxChatAsk,
  CrmInboxConversationOptions,
  CrmInboxListFilter,
  CrmInboxListOptions,
  CrmInboxQueryOptions,
} from './crm-inbox-api.types';

/** Events refresh these sooner (crm-inbox-live.ts); a stale read only waits this long. */
export const CRM_INBOX_STALE_MS = 30_000;

const listKey = (filter: CrmInboxListFilter) =>
  filter.as ? crmInboxKeys.previewList({ as: filter.as, of: filter }) : crmInboxKeys.list(filter);

/** GET /crm/inbox/conversations as an infinite query: one page per cursor, none after null. */
export const crmInboxListQuery = (
  calls: Pick<CrmInboxCalls, 'list'>,
  filter: CrmInboxListFilter,
): CrmInboxListOptions => ({
  queryKey: listKey(filter),
  queryFn: ({ pageParam }) => calls.list({ ...filter, cursor: pageParam }),
  initialPageParam: undefined,
  getNextPageParam: (last) => last.next_cursor ?? undefined,
  staleTime: CRM_INBOX_STALE_MS,
});

export const crmInboxTeamQuery = (
  calls: Pick<CrmInboxCalls, 'team'>,
): CrmInboxQueryOptions<CrmInboxTeam> => ({
  queryKey: crmInboxKeys.team(),
  queryFn: () => calls.team(),
  staleTime: CRM_INBOX_STALE_MS,
});

/** «None yet» is stale at once, so the screen the first message mounts finds the new chat. */
export const crmInboxConversationQuery = (
  calls: Pick<CrmInboxCalls, 'conversation'>,
  thread: string,
): CrmInboxConversationOptions => ({
  queryKey: crmInboxKeys.conversation(thread),
  queryFn: () => calls.conversation(thread),
  staleTime: ({ state }) => (state.data?.conversation_id ? CRM_INBOX_STALE_MS : 0),
});

export const crmInboxStateQuery = (
  calls: Pick<CrmInboxCalls, 'state'>,
  ask: CrmInboxChatAsk,
): CrmInboxQueryOptions<CrmInboxState> => ({
  queryKey: ask.as
    ? crmInboxKeys.previewState({ as: ask.as, of: ask.id })
    : crmInboxKeys.state(ask.id),
  queryFn: () => calls.state(ask),
  staleTime: CRM_INBOX_STALE_MS,
});

export const crmInboxNotesQuery = (
  calls: Pick<CrmInboxCalls, 'notes'>,
  ask: CrmInboxChatAsk,
): CrmInboxQueryOptions<CrmInboxNotes> => ({
  queryKey: ask.as
    ? crmInboxKeys.previewNotes({ as: ask.as, of: ask.id })
    : crmInboxKeys.notes(ask.id),
  queryFn: () => calls.notes(ask),
  staleTime: CRM_INBOX_STALE_MS,
});
