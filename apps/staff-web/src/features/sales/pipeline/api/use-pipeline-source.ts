import type { CrmPipelineSource } from '@ab/settings';
import { usePublicConfig } from '@ab/web-kit';

/** crm_pipeline_source from the public settings: the lead statuses or the custom pipelines. */
export const usePipelineSource = (): CrmPipelineSource => usePublicConfig().crm_pipeline_source;
