import {
  crmDealCalls,
  crmDealMoveMutation,
  crmDealWriteMutation,
  crmPipelineCalls,
  crmPipelineMoveMutation,
  crmPipelinesCalls,
} from '@ab/client-core';
import { call } from '@ab/web-kit';

/** The pipeline's routes (/crm/pipeline/…, 404 while crm_pipeline_enabled is off). */
export const pipelineCalls = crmPipelineCalls(call);

/** The one write, with the keys it makes stale. */
export const pipelineMove = crmPipelineMoveMutation(pipelineCalls);

/** The deal routes of custom pipelines (409 source_changed on lead statuses). */
export const dealCalls = crmDealCalls(call);

export const dealMove = crmDealMoveMutation(dealCalls);

export const dealCreate = crmDealWriteMutation(dealCalls);

/** Managing pipelines and stages, and the stage source. */
export const pipelinesCalls = crmPipelinesCalls(call);
