import type {
  DealBoard,
  DealCardsPage,
  DealContact,
  DealsOfChat,
  DealWriteResult,
  PipelinesView,
} from '@ab/shared';
import { crmPipelineKeys as keys } from './crm-pipeline.keys';
import type { CrmPipelineMutation, CrmPipelineQueryOptions } from './crm-pipeline-api.types';
import { CRM_PIPELINE_STALE_MS } from './crm-pipeline.query-options';
import type {
  CrmDealBoardAsk,
  CrmDealCalls,
  CrmDealPagerOptions,
  CrmDealStageAsk,
} from './crm-deal-api.types';

type Ask = CrmDealStageAsk & { cursor: string | undefined };

/** The deal board of one pipeline (none = the first usable one). */
export const crmDealBoardQuery = (
  calls: Pick<CrmDealCalls, 'board'>,
  ask: CrmDealBoardAsk,
): CrmPipelineQueryOptions<DealBoard> => ({
  queryKey: keys.dealBoard(ask),
  queryFn: () => calls.board(ask),
  staleTime: CRM_PIPELINE_STALE_MS,
});

/** One web page of a stage's deals: the cursor is part of the key. */
export const crmDealPageQuery = (
  calls: Pick<CrmDealCalls, 'cards'>,
  ask: Ask,
): CrmPipelineQueryOptions<DealCardsPage> => ({
  queryKey: keys.dealPage(ask),
  queryFn: () => calls.cards(ask),
  staleTime: CRM_PIPELINE_STALE_MS,
});

/** The phone's one LazyList of a stage's deals. */
export const crmDealListQuery = (
  calls: Pick<CrmDealCalls, 'cards'>,
  ask: CrmDealStageAsk,
): CrmDealPagerOptions => ({
  queryKey: keys.dealList(ask),
  queryFn: ({ pageParam }) => calls.cards({ ...ask, cursor: pageParam }),
  initialPageParam: undefined,
  getNextPageParam: (last) => last.next_cursor ?? undefined,
  staleTime: CRM_PIPELINE_STALE_MS,
});

/** The «الصفقات» block of a chat's contact panel. */
export const crmDealsOfChatQuery = (
  calls: Pick<CrmDealCalls, 'ofChat'>,
  conversation: string,
): CrmPipelineQueryOptions<DealsOfChat> => ({
  queryKey: keys.ofChat(conversation),
  queryFn: () => calls.ofChat(conversation),
  staleTime: CRM_PIPELINE_STALE_MS,
});

/** The deal dialog's contact search. */
export const crmDealContactsQuery = (
  calls: Pick<CrmDealCalls, 'contacts'>,
  q: string,
): CrmPipelineQueryOptions<{ items: DealContact[] }> => ({
  queryKey: keys.contacts(q),
  queryFn: () => calls.contacts(q),
  staleTime: CRM_PIPELINE_STALE_MS,
});

/** Every live pipeline with its stages: the picker, the stages page and the source choice. */
export const crmPipelinesQuery = (
  calls: Pick<CrmDealCalls, 'pipelines'>,
): CrmPipelineQueryOptions<PipelinesView> => ({
  queryKey: keys.pipelines(),
  queryFn: () => calls.pipelines(),
  staleTime: CRM_PIPELINE_STALE_MS,
});

/** A deal move: the deal reads are stale once it settles, refused or not. */
export const crmDealMoveMutation = (
  calls: Pick<CrmDealCalls, 'move'>,
): CrmPipelineMutation<Parameters<CrmDealCalls['move']>[0], DealWriteResult> => ({
  mutationFn: calls.move,
  staleKeys: () => [keys.deals()],
});

/** A new deal: the deal reads are stale once it settles. */
export const crmDealWriteMutation = (
  calls: Pick<CrmDealCalls, 'create'>,
): CrmPipelineMutation<Parameters<CrmDealCalls['create']>[0], DealWriteResult> => ({
  mutationFn: calls.create,
  staleKeys: () => [keys.deals()],
});

/** A pipeline, stage or source write: every pipeline read is stale (names, order, source). */
export const crmPipelinesWriteMutation = <I, O>(
  mutationFn: (input: I) => Promise<O>,
): CrmPipelineMutation<I, O> => ({ mutationFn, staleKeys: () => [keys.all()] });
