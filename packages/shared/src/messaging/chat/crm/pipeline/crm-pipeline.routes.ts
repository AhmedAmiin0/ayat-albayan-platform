import { defineRoute } from '@ab/core';
import {
  pipelineBoardQuerySchema,
  pipelineBoardSchema,
  pipelineCardsPageSchema,
  pipelineCardsQuerySchema,
} from './pipeline-board.schemas';
import {
  pipelineLeadParamsSchema,
  pipelineMoveBodySchema,
  pipelineMoveResultSchema,
} from './pipeline-move.schemas';

// docs/77-crm-pipeline-plan Task 4: every route sits behind the pipeline section (404 while off).
const tags = ['pipeline'] as const;

export const crmPipelineRoutes = {
  /** 200; every stage's count and first cards, the owner choices and server_now. */
  board: defineRoute({
    method: 'GET',
    path: '/crm/pipeline',
    query: pipelineBoardQuerySchema,
    response: pipelineBoardSchema,
    permissions: ['pipeline.read'],
    tags,
  }),
  /** 200; one keyset page of a stage. */
  cards: defineRoute({
    method: 'GET',
    path: '/crm/pipeline/cards',
    query: pipelineCardsQuerySchema,
    response: pipelineCardsPageSchema,
    permissions: ['pipeline.read'],
    tags,
  }),
  /** 200; 409 move_refused, needs_confirm or stage_changed; 403 not_your_lead; 404 gone. */
  move: defineRoute({
    method: 'POST',
    path: '/crm/pipeline/leads/:id/move',
    params: pipelineLeadParamsSchema,
    body: pipelineMoveBodySchema,
    response: pipelineMoveResultSchema,
    permissions: ['pipeline.move'],
    tags,
  }),
};
