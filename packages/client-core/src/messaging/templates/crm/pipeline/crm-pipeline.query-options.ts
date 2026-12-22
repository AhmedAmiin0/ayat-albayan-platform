import type { PipelineBoard, PipelineCardsPage, PipelineMoveResult } from '@ab/shared';
import { crmPipelineKeys as keys } from './crm-pipeline.keys';
import type {
  CrmPipelineCalls,
  CrmPipelineMoveAsk,
  CrmPipelineMutation,
  CrmPipelinePagerOptions,
  CrmPipelineQueryOptions,
  CrmPipelineStageAsk,
} from './crm-pipeline-api.types';

/** Events refresh these sooner (crm-pipeline-live.ts); a stale read only waits this long. */
export const CRM_PIPELINE_STALE_MS = 30_000;

/** The board: every stage's count and first cards. */
export const crmPipelineBoardQuery = (
  calls: Pick<CrmPipelineCalls, 'board'>,
  owner: CrmPipelineStageAsk['owner'],
): CrmPipelineQueryOptions<PipelineBoard> => ({
  queryKey: keys.board(owner),
  queryFn: () => calls.board(owner),
  staleTime: CRM_PIPELINE_STALE_MS,
});

/** One web page of a stage: the cursor is part of the key, so «previous» reads the cache. */
export const crmPipelinePageQuery = (
  calls: Pick<CrmPipelineCalls, 'cards'>,
  ask: CrmPipelineStageAsk & { cursor: string | undefined },
): CrmPipelineQueryOptions<PipelineCardsPage> => ({
  queryKey: keys.page(ask),
  queryFn: () =>
    calls.cards({ stage: ask.stage, owner: ask.owner, limit: ask.limit, cursor: ask.cursor }),
  staleTime: CRM_PIPELINE_STALE_MS,
});

/** The phone's one LazyList: an infinite query over the same pages. */
export const crmPipelineListQuery = (
  calls: Pick<CrmPipelineCalls, 'cards'>,
  ask: CrmPipelineStageAsk,
): CrmPipelinePagerOptions => ({
  queryKey: keys.list(ask),
  queryFn: ({ pageParam }) => calls.cards({ ...ask, cursor: pageParam }),
  initialPageParam: undefined,
  getNextPageParam: (last) => last.next_cursor ?? undefined,
  staleTime: CRM_PIPELINE_STALE_MS,
});

/** The one write: every pipeline read is stale once it settles, refused or not. */
export const crmPipelineMoveMutation = (
  calls: Pick<CrmPipelineCalls, 'move'>,
): CrmPipelineMutation<CrmPipelineMoveAsk, PipelineMoveResult> => ({
  mutationFn: calls.move,
  staleKeys: () => [keys.all()],
});
