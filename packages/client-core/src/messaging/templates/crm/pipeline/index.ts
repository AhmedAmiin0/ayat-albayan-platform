export { crmPipelineCalls } from './crm-pipeline-api';
export { crmPipelineKeys } from './crm-pipeline.keys';
export { crmPipelineStaleKeys } from './crm-pipeline-live';
export {
  CRM_PIPELINE_STALE_MS,
  crmPipelineBoardQuery,
  crmPipelineListQuery,
  crmPipelineMoveMutation,
  crmPipelinePageQuery,
} from './crm-pipeline.query-options';
export type {
  CrmPipelineCalls,
  CrmPipelineMoveAsk,
  CrmPipelineMutation,
  CrmPipelinePagerOptions,
  CrmPipelineQueryOptions,
  CrmPipelineStageAsk,
} from './crm-pipeline-api.types';
export { crmDealCalls, crmPipelinesCalls } from './crm-deal-api';
export {
  crmDealBoardQuery,
  crmDealContactsQuery,
  crmDealListQuery,
  crmDealMoveMutation,
  crmDealPageQuery,
  crmDealsOfChatQuery,
  crmDealWriteMutation,
  crmPipelinesQuery,
  crmPipelinesWriteMutation,
} from './crm-deal.query-options';
export type {
  CrmDealBoardAsk,
  CrmDealCalls,
  CrmDealPagerOptions,
  CrmDealStageAsk,
  CrmIdAsk,
  CrmPipelinesCalls,
} from './crm-deal-api.types';
