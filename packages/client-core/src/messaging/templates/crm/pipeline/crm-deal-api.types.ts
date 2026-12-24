import type {
  DealBoard,
  DealCardsPage,
  DealCardsQuery,
  DealContact,
  DealCreateBody,
  DealMoveBody,
  DealsOfChat,
  DealUpdateBody,
  DealWriteResult,
  PipelineCreateBody,
  PipelineOwner,
  PipelinesView,
  PipelineSourceBody,
  PipelineUpdateBody,
} from '@ab/shared';

export interface CrmDealBoardAsk {
  pipeline: string | undefined;
  owner: PipelineOwner | undefined;
}

/** One stage's list of deals: its filters without the cursor (the pager walks it). */
export interface CrmDealStageAsk {
  pipeline: string;
  stage: string;
  owner: PipelineOwner | undefined;
  limit: number;
}

export interface CrmIdAsk<B> {
  id: string;
  body: B;
}

/** The deal routes on one api client (custom source only). */
export interface CrmDealCalls {
  board: (ask: CrmDealBoardAsk) => Promise<DealBoard>;
  cards: (query: DealCardsQuery) => Promise<DealCardsPage>;
  ofChat: (conversation: string) => Promise<DealsOfChat>;
  contacts: (q: string) => Promise<{ items: DealContact[] }>;
  create: (body: DealCreateBody) => Promise<DealWriteResult>;
  update: (ask: CrmIdAsk<DealUpdateBody>) => Promise<DealWriteResult>;
  move: (ask: CrmIdAsk<DealMoveBody>) => Promise<DealWriteResult>;
  pipelines: () => Promise<PipelinesView>;
}

/** Managing pipelines and stages (web only) and the stage source. */
export interface CrmPipelinesCalls {
  create: (body: PipelineCreateBody) => Promise<{ id: string }>;
  update: (ask: CrmIdAsk<PipelineUpdateBody>) => Promise<{ id: string }>;
  createStage: (ask: CrmIdAsk<PipelineCreateBody>) => Promise<{ id: string }>;
  updateStage: (ask: CrmIdAsk<PipelineUpdateBody>) => Promise<{ id: string }>;
  source: (body: PipelineSourceBody) => Promise<PipelineSourceBody>;
}

/** useInfiniteQuery's options of the phone's one list of a stage's deals. */
export interface CrmDealPagerOptions {
  queryKey: readonly unknown[];
  queryFn: (ctx: { pageParam: string | undefined }) => Promise<DealCardsPage>;
  initialPageParam: string | undefined;
  getNextPageParam: (last: DealCardsPage) => string | undefined;
  staleTime: number;
}
