import type {
  CrmInboxAssign,
  CrmInboxAvailability,
  CrmInboxConversation,
  CrmInboxListQuery,
  CrmInboxNote,
  CrmInboxNoteAdd,
  CrmInboxNotes,
  CrmInboxPage,
  CrmInboxPreviewRole,
  CrmInboxState,
  CrmInboxStatusChange,
  CrmInboxTeam,
} from '@ab/shared';

/** A list's filters: the query without the page cursor (the infinite query pages it). */
export type CrmInboxListFilter = Omit<CrmInboxListQuery, 'cursor'>;

/** A preview's key part: the role it shows and what it reads. */
export interface CrmInboxPreviewKey<T> {
  as: CrmInboxPreviewRole;
  of: T;
}

/** One chat, read as the viewer or (`as`) as a previewed role. */
export interface CrmInboxChatAsk {
  id: string;
  as?: CrmInboxPreviewRole | undefined;
}

export interface CrmInboxCalls {
  list: (q: CrmInboxListFilter & { cursor?: string | undefined }) => Promise<CrmInboxPage>;
  team: () => Promise<CrmInboxTeam>;
  /** By the thread key a chat opens with (a phone, or a teacher's ref). */
  conversation: (thread: string) => Promise<CrmInboxConversation>;
  state: (ask: CrmInboxChatAsk) => Promise<CrmInboxState>;
  notes: (ask: CrmInboxChatAsk) => Promise<CrmInboxNotes>;
  claim: (id: string) => Promise<CrmInboxState>;
  assign: (input: { id: string } & CrmInboxAssign) => Promise<CrmInboxState>;
  status: (input: { id: string; change: CrmInboxStatusChange }) => Promise<CrmInboxState>;
  addNote: (input: { id: string } & CrmInboxNoteAdd) => Promise<CrmInboxNote>;
  read: (id: string) => Promise<void>;
  viewing: (id: string) => Promise<void>;
  availability: (body: CrmInboxAvailability) => Promise<CrmInboxAvailability>;
}

/** useInfiniteQuery's options of the list (plain: client-core has no react-query). */
export interface CrmInboxListOptions {
  queryKey: readonly unknown[];
  queryFn: (ctx: { pageParam: string | undefined }) => Promise<CrmInboxPage>;
  initialPageParam: string | undefined;
  getNextPageParam: (last: CrmInboxPage) => string | undefined;
  staleTime: number;
}

/** useQuery's options of one read. */
export interface CrmInboxQueryOptions<T> {
  queryKey: readonly unknown[];
  queryFn: () => Promise<T>;
  staleTime: number;
}

/** useQuery's options of the lookup: how long it stays fresh depends on its answer. */
export interface CrmInboxConversationOptions {
  queryKey: readonly unknown[];
  queryFn: () => Promise<CrmInboxConversation>;
  staleTime: (query: { state: { data: CrmInboxConversation | undefined } }) => number;
}

/** useMutation's options, with the keys to invalidate once it settles. */
export interface CrmInboxMutation<I, O> {
  mutationFn: (input: I) => Promise<O>;
  staleKeys: (input: I) => (readonly unknown[])[];
}

/** One chat a write acts on. */
export interface CrmInboxTarget {
  id: string;
}

export interface CrmInboxMutations {
  claim: CrmInboxMutation<CrmInboxTarget, CrmInboxState>;
  assign: CrmInboxMutation<CrmInboxTarget & CrmInboxAssign, CrmInboxState>;
  status: CrmInboxMutation<CrmInboxTarget & { change: CrmInboxStatusChange }, CrmInboxState>;
  addNote: CrmInboxMutation<CrmInboxTarget & CrmInboxNoteAdd, CrmInboxNote>;
  read: CrmInboxMutation<CrmInboxTarget, void>;
  viewing: CrmInboxMutation<CrmInboxTarget, void>;
  availability: CrmInboxMutation<CrmInboxAvailability, CrmInboxAvailability>;
}
