import type {
  PipelineBoard,
  PipelineCardsPage,
  PipelineCardsQuery,
  PipelineMoveBody,
  PipelineMoveResult,
  PipelineOwner,
} from '@ab/shared';

/** The pipeline's routes on one api client. */
export interface CrmPipelineCalls {
  board: (owner: PipelineOwner | undefined) => Promise<PipelineBoard>;
  cards: (query: PipelineCardsQuery) => Promise<PipelineCardsPage>;
  move: (ask: CrmPipelineMoveAsk) => Promise<PipelineMoveResult>;
}

export interface CrmPipelineMoveAsk {
  id: string;
  body: PipelineMoveBody;
}

/** One stage's list: its filters without the cursor (the pager walks it). */
export interface CrmPipelineStageAsk {
  stage: PipelineCardsQuery['stage'];
  owner: PipelineOwner | undefined;
  limit: number;
}

/** useQuery's options (plain: client-core has no react-query). */
export interface CrmPipelineQueryOptions<T> {
  queryKey: readonly unknown[];
  queryFn: () => Promise<T>;
  staleTime: number;
}

/** useInfiniteQuery's options of the phone's one list. */
export interface CrmPipelinePagerOptions {
  queryKey: readonly unknown[];
  queryFn: (ctx: { pageParam: string | undefined }) => Promise<PipelineCardsPage>;
  initialPageParam: string | undefined;
  getNextPageParam: (last: PipelineCardsPage) => string | undefined;
  staleTime: number;
}

/** useMutation's options, with the keys to invalidate once it settles. */
export interface CrmPipelineMutation<I, O> {
  mutationFn: (input: I) => Promise<O>;
  staleKeys: (input: I) => (readonly unknown[])[];
}
