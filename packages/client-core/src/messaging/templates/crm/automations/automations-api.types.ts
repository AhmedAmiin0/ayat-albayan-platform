import type {
  AutomationCreate,
  AutomationDetail,
  AutomationList,
  AutomationPublish,
  AutomationRow,
  AutomationRuns,
  AutomationRunsQuery,
  AutomationSave,
  AutomationSwitch,
  AutomationTest,
  RunState,
} from '@ab/shared';

export interface AutomationAsk<B> {
  id: string;
  body: B;
}

export interface AutomationsCalls {
  list: () => Promise<AutomationList>;
  create: (body: AutomationCreate) => Promise<AutomationDetail>;
  read: (id: string) => Promise<AutomationDetail>;
  save: (ask: AutomationAsk<AutomationSave>) => Promise<AutomationDetail>;
  publish: (ask: AutomationAsk<AutomationPublish>) => Promise<AutomationDetail>;
  setState: (ask: AutomationAsk<AutomationSwitch>) => Promise<AutomationRow>;
  test: (ask: AutomationAsk<AutomationTest>) => Promise<{ run_id: string }>;
  runs: (ask: { id: string; query: AutomationRunsQuery }) => Promise<AutomationRuns>;
  contactOpen: (contactId: string) => Promise<{ open: boolean }>;
  contactStop: (contactId: string) => Promise<{ ended: number }>;
}

export interface AutomationsQueryOptions<T> {
  queryKey: readonly unknown[];
  queryFn: () => Promise<T>;
  staleTime: number;
}

export interface AutomationRunsAsk {
  id: string;
  state: RunState | null;
}

export interface AutomationRunsPager {
  queryKey: readonly unknown[];
  queryFn: (ctx: { pageParam: string | undefined }) => Promise<AutomationRuns>;
  initialPageParam: string | undefined;
  getNextPageParam: (last: AutomationRuns) => string | undefined;
  staleTime: number;
}

/** useMutation's options, with the keys to invalidate once it settles. */
export interface AutomationsMutation<I, O> {
  mutationFn: (input: I) => Promise<O>;
  staleKeys: (input: I) => (readonly unknown[])[];
}

type WriteKey = 'create' | 'save' | 'publish' | 'setState' | 'test' | 'contactStop';
export type AutomationsMutations = {
  [P in WriteKey]: AutomationsCalls[P] extends (input: infer I) => Promise<infer O>
    ? AutomationsMutation<I, O>
    : never;
};

/** A refusal's words in crm.automations (errors.* or a top-level key). */
export type AutomationErrorKey =
  | 'stale'
  | 'state_changed'
  | 'no_version'
  | 'not_team'
  | 'already_running'
  | 'followUpsActive'
  | 'offline'
  | 'generic';
