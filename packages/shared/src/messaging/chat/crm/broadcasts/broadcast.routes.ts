import { defineRoute } from '@ab/core';
import {
  broadcastCreatedSchema,
  broadcastDetailSchema as detail,
  broadcastListSchema,
  broadcastMovedSchema,
  broadcastParamsIdSchema as params,
  broadcastPeoplePageSchema,
  broadcastPreviewSchema,
  broadcastTaggedSchema,
  broadcastTemplatesSchema,
} from './broadcast-api.schemas';
import {
  broadcastCreateSchema,
  broadcastDraftPatchSchema,
  broadcastListQuerySchema,
  broadcastMoveSchema,
  broadcastPeopleQuerySchema,
  broadcastStartSchema,
  broadcastTagSchema,
} from './broadcast-requests.schemas';

const BASE = '/crm/broadcasts';
const send = { permissions: ['broadcast.send'], tags: ['broadcasts'] } as const;

/** «الحملات» (docs/77-crm-campaigns-plan, Routes): 404 while the section is off. */
export const crmBroadcastRoutes = {
  list: defineRoute({
    ...send,
    method: 'GET',
    path: BASE,
    query: broadcastListQuerySchema,
    response: broadcastListSchema,
  }),
  create: defineRoute({
    ...send,
    method: 'POST',
    path: BASE,
    body: broadcastCreateSchema,
    response: broadcastCreatedSchema,
  }),
  templates: defineRoute({
    ...send,
    method: 'GET',
    path: `${BASE}/templates`,
    response: broadcastTemplatesSchema,
  }),
  read: defineRoute({ ...send, method: 'GET', path: `${BASE}/:id`, params, response: detail }),
  /** 409 not_draft, stale. */
  patch: defineRoute({
    ...send,
    method: 'PATCH',
    path: `${BASE}/:id`,
    params,
    body: broadcastDraftPatchSchema,
    response: detail,
  }),
  preview: defineRoute({
    ...send,
    method: 'GET',
    path: `${BASE}/:id/preview`,
    params,
    response: broadcastPreviewSchema,
  }),
  /** 409 no_phone; 429 test_too_soon. */
  test: defineRoute({
    ...send,
    method: 'POST',
    path: `${BASE}/:id/test`,
    params,
    response: broadcastMovedSchema,
  }),
  /** 409 estimate_changed (new counts), empty_audience, template_not_ready, sender_busy. */
  start: defineRoute({
    ...send,
    method: 'POST',
    path: `${BASE}/:id/start`,
    params,
    body: broadcastStartSchema,
    response: broadcastMovedSchema,
  }),
  /** 409 state_changed (with the state and version). */
  move: defineRoute({
    ...send,
    method: 'POST',
    path: `${BASE}/:id/move`,
    params,
    body: broadcastMoveSchema,
    response: broadcastMovedSchema,
  }),
  /** 403 no_tag_right without contacts.edit. */
  tag: defineRoute({
    ...send,
    method: 'POST',
    path: `${BASE}/:id/tag`,
    params,
    body: broadcastTagSchema,
    response: broadcastTaggedSchema,
  }),
  /** 403 needs_inbox_read: names need inbox.read over everyone. */
  people: defineRoute({
    ...send,
    method: 'GET',
    path: `${BASE}/:id/people`,
    params,
    query: broadcastPeopleQuerySchema,
    response: broadcastPeoplePageSchema,
  }),
};
