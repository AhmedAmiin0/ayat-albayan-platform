import { z } from 'zod';

/** Where the pipeline's stages come from: the lead statuses, or the custom pipelines. */
export const CRM_PIPELINE_SOURCES = ['lead_status', 'custom'] as const;
export const crmPipelineSourceSchema = z.enum(CRM_PIPELINE_SOURCES);
