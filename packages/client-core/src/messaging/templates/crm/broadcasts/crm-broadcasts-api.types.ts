import type {
  BroadcastCreate,
  BroadcastDetail,
  BroadcastDraftPatch,
  BroadcastList,
  BroadcastMove,
  BroadcastOutcome,
  BroadcastPeoplePage,
  BroadcastPreview,
  BroadcastStart,
  BroadcastState,
  BroadcastTemplate,
} from '@ab/shared';

/** A list's filter: the state tab (none = all). */
export interface BroadcastListFilter {
  state?: BroadcastState;
}

export interface BroadcastAsk<T> {
  id: string;
  body: T;
}

export interface BroadcastMoved {
  state: BroadcastState;
  version: number;
}

/** The campaigns routes on one api client. */
export interface CrmBroadcastsCalls {
  list: (q: BroadcastListFilter & { cursor?: string }) => Promise<BroadcastList>;
  create: (body: BroadcastCreate) => Promise<{ id: string }>;
  templates: () => Promise<{ items: BroadcastTemplate[] }>;
  one: (id: string) => Promise<BroadcastDetail>;
  patch: (ask: BroadcastAsk<BroadcastDraftPatch>) => Promise<BroadcastDetail>;
  preview: (id: string) => Promise<BroadcastPreview>;
  test: (id: string) => Promise<BroadcastMoved>;
  start: (ask: BroadcastAsk<BroadcastStart>) => Promise<BroadcastMoved>;
  move: (ask: BroadcastAsk<BroadcastMove>) => Promise<BroadcastMoved>;
  tag: (ask: BroadcastAsk<{ tag_id: string; who: BroadcastOutcome }>) => Promise<{
    added: number;
    skipped: number;
  }>;
  people: (q: {
    id: string;
    outcome?: BroadcastOutcome;
    cursor?: string;
  }) => Promise<BroadcastPeoplePage>;
}

/** A read as useQuery options (client-core holds no react-query). */
export interface BroadcastQueryOptions<T> {
  queryKey: readonly unknown[];
  queryFn: () => Promise<T>;
  staleTime: number;
}

/** useInfiniteQuery's options of a pager over keyset pages. */
export interface BroadcastPagerOptions<P extends { next_cursor: string | null }> {
  queryKey: readonly unknown[];
  queryFn: (ctx: { pageParam: string | undefined }) => Promise<P>;
  initialPageParam: string | undefined;
  getNextPageParam: (last: P) => string | undefined;
  staleTime: number;
}

/** A write as useMutation options with the keys it makes stale. */
export interface BroadcastMutation<A, R> {
  mutationFn: (ask: A) => Promise<R>;
  staleKeys: (ask: A) => (readonly unknown[])[];
}

/** The words a refused write is told with (crm.campaigns in ar.json / en.json). */
export interface BroadcastErrorWords {
  errors: Readonly<Record<string, string>> & { load: string };
  estimateChanged: string;
}

/** The writes of Campaigns (crmBroadcastsMutations). */
export interface CrmBroadcastsMutations {
  create: BroadcastMutation<BroadcastCreate, { id: string }>;
  patch: BroadcastMutation<BroadcastAsk<BroadcastDraftPatch>, BroadcastDetail>;
  test: BroadcastMutation<string, BroadcastMoved>;
  start: BroadcastMutation<BroadcastAsk<BroadcastStart>, BroadcastMoved>;
  move: BroadcastMutation<BroadcastAsk<BroadcastMove>, BroadcastMoved>;
  tag: BroadcastMutation<
    BroadcastAsk<{ tag_id: string; who: BroadcastOutcome }>,
    { added: number; skipped: number }
  >;
}
