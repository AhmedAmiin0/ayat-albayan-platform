import { crmPipelineCalls, crmPipelineMoveMutation } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

/** The pipeline's routes (/crm/pipeline…, 404 while crm_pipeline_enabled is off). */
export const pipelineCalls = crmPipelineCalls(call);

/** The one write, with the keys it makes stale. */
export const pipelineMove = crmPipelineMoveMutation(pipelineCalls);
