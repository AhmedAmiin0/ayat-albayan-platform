import {
  crmDealCalls,
  crmPipelinesCalls,
  crmPipelinesQuery,
  crmSectionCalls,
  crmSectionsQuery as sectionsQuery,
} from '@ab/client-core';
import { call } from '@ab/mobile-kit';

// GET needs settings.read, PUT settings.write; the API checks both.
export const crmSections = crmSectionCalls(call);

export const crmSectionsQuery = sectionsQuery(call);

/** PUT /admin/crm/pipeline/source (settings.write; 404 while the pipeline section is off). */
export const pipelineSource = crmPipelinesCalls(call).source;

/** GET /crm/pipelines: whether a pipeline is usable, so custom may be chosen. */
export const pipelinesQuery = crmPipelinesQuery(crmDealCalls(call));
