import { defineRoute } from '@ab/core';
import {
  pipelineCreateBodySchema,
  pipelineIdParamsSchema,
  pipelineSavedSchema,
  pipelineSourceBodySchema,
  pipelineSourceResultSchema,
  pipelinesViewSchema,
  pipelineUpdateBodySchema,
} from './pipelines.schemas';

// docs/77-crm-pipeline-plan Task 9: managing custom pipelines (web only) and the stage source,
// behind the pipeline section (404 while off).
const tags = ['pipeline'] as const;

export const crmPipelinesRoutes = {
  /** 200; every live pipeline with its live stages, the source and the manage right. */
  list: defineRoute({
    method: 'GET',
    path: '/crm/pipelines',
    response: pipelinesViewSchema,
    permissions: ['pipeline.read'],
    tags,
  }),
  /** 201; a new pipeline at the end. */
  create: defineRoute({
    method: 'POST',
    path: '/crm/pipelines',
    body: pipelineCreateBodySchema,
    response: pipelineSavedSchema,
    permissions: ['pipeline.manage'],
    tags,
  }),
  /** 200; 409 pipeline_not_empty or pipeline_in_use; 404 gone. */
  update: defineRoute({
    method: 'PATCH',
    path: '/crm/pipelines/:id',
    params: pipelineIdParamsSchema,
    body: pipelineUpdateBodySchema,
    response: pipelineSavedSchema,
    permissions: ['pipeline.manage'],
    tags,
  }),
  /** 201; a new stage at the end of the pipeline; 404 gone. */
  createStage: defineRoute({
    method: 'POST',
    path: '/crm/pipelines/:id/stages',
    params: pipelineIdParamsSchema,
    body: pipelineCreateBodySchema,
    response: pipelineSavedSchema,
    permissions: ['pipeline.manage'],
    tags,
  }),
  /** 200; 409 stage_not_empty or pipeline_in_use; 404 gone. */
  updateStage: defineRoute({
    method: 'PATCH',
    path: '/crm/pipelines/stages/:id',
    params: pipelineIdParamsSchema,
    body: pipelineUpdateBodySchema,
    response: pipelineSavedSchema,
    permissions: ['pipeline.manage'],
    tags,
  }),
  /** 200; audited; 409 pipeline_missing for custom while no pipeline is usable. */
  source: defineRoute({
    method: 'PUT',
    path: '/admin/crm/pipeline/source',
    body: pipelineSourceBodySchema,
    response: pipelineSourceResultSchema,
    permissions: ['settings.write'],
    tags,
  }),
};
