import { defineRoute } from '@ab/core';
import {
  dealBoardQuerySchema,
  dealBoardSchema,
  dealCardsPageSchema,
  dealCardsQuerySchema,
  dealContactsQuerySchema,
  dealContactsSchema,
  dealsOfChatQuerySchema,
  dealsOfChatSchema,
} from './deal-board.schemas';
import {
  dealCreateBodySchema,
  dealMoveBodySchema,
  dealUpdateBodySchema,
  dealWriteResultSchema,
} from './deal-write.schemas';
import { pipelineIdParamsSchema } from './pipelines.schemas';

// docs/77-crm-pipeline-plan Task 9: behind the pipeline section (404 while off); 409
// source_changed while lead statuses are the source; 403 contacts_required without contacts.read
// (checked by the service and in SQL: a route's permissions are any-of).
const tags = ['pipeline'] as const;

export const crmDealRoutes = {
  /** 200; the chosen pipeline's stages with counts and first deals, owners and server_now. */
  board: defineRoute({
    method: 'GET',
    path: '/crm/pipeline/custom',
    query: dealBoardQuerySchema,
    response: dealBoardSchema,
    permissions: ['pipeline.read'],
    tags,
  }),
  /** 200; one keyset page of a stage. */
  cards: defineRoute({
    method: 'GET',
    path: '/crm/pipeline/custom/cards',
    query: dealCardsQuerySchema,
    response: dealCardsPageSchema,
    permissions: ['pipeline.read'],
    tags,
  }),
  /** 200; the deals of a chat's contact, for the contact panel. */
  ofChat: defineRoute({
    method: 'GET',
    path: '/crm/pipeline/deals',
    query: dealsOfChatQuerySchema,
    response: dealsOfChatSchema,
    permissions: ['pipeline.read'],
    tags,
  }),
  /** 200; contacts the viewer may see, for the deal dialog. */
  contacts: defineRoute({
    method: 'GET',
    path: '/crm/pipeline/contacts',
    query: dealContactsQuerySchema,
    response: dealContactsSchema,
    permissions: ['pipeline.move'],
    tags,
  }),
  /** 201; 404 contact gone; 409 stage_missing. */
  create: defineRoute({
    method: 'POST',
    path: '/crm/pipeline/deals',
    body: dealCreateBodySchema,
    response: dealWriteResultSchema,
    permissions: ['pipeline.move'],
    tags,
  }),
  /** 200; 404 gone. */
  update: defineRoute({
    method: 'PATCH',
    path: '/crm/pipeline/deals/:id',
    params: pipelineIdParamsSchema,
    body: dealUpdateBodySchema,
    response: dealWriteResultSchema,
    permissions: ['pipeline.move'],
    tags,
  }),
  /** 200; 409 stage_changed or stage_missing; 404 gone. */
  move: defineRoute({
    method: 'POST',
    path: '/crm/pipeline/deals/:id/move',
    params: pipelineIdParamsSchema,
    body: dealMoveBodySchema,
    response: dealWriteResultSchema,
    permissions: ['pipeline.move'],
    tags,
  }),
};
