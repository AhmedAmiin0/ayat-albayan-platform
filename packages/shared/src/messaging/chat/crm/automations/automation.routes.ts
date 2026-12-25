import { defineRoute } from '@ab/core';
import {
  automationContactOpenSchema,
  automationContactParamsSchema as contact,
  automationContactStoppedSchema,
  automationCreateSchema,
  automationDetailSchema as detail,
  automationListSchema,
  automationParamsSchema as params,
  automationPublishSchema,
  automationRowSchema,
  automationRunsQuerySchema,
  automationRunsSchema,
  automationSaveSchema,
  automationSwitchSchema,
  automationTestedSchema,
  automationTestSchema,
} from './automation-api.schemas';

const BASE = '/crm/automations';
const manage = { permissions: ['automation.manage'], tags: ['automations'] } as const;
const chat = { permissions: ['inbox.send'], tags: ['automations'] } as const;

/** The automations section (docs/77-crm-automations-plan, Routes): 404 while the section is off. */
export const crmAutomationRoutes = {
  list: defineRoute({ ...manage, method: 'GET', path: BASE, response: automationListSchema }),
  create: defineRoute({
    ...manage,
    method: 'POST',
    path: BASE,
    body: automationCreateSchema,
    response: detail,
  }),
  read: defineRoute({ ...manage, method: 'GET', path: `${BASE}/:id`, params, response: detail }),
  /** 409 stale: someone saved since this version. */
  save: defineRoute({
    ...manage,
    method: 'PUT',
    path: `${BASE}/:id/draft`,
    params,
    body: automationSaveSchema,
    response: detail,
  }),
  /** 422 with the problems; 409 stale. */
  publish: defineRoute({
    ...manage,
    method: 'POST',
    path: `${BASE}/:id/publish`,
    params,
    body: automationPublishSchema,
    response: detail,
  }),
  /** 409 state_changed, follow_ups_active or no_version. */
  setState: defineRoute({
    ...manage,
    method: 'POST',
    path: `${BASE}/:id/state`,
    params,
    body: automationSwitchSchema,
    response: automationRowSchema,
  }),
  /** 202; 409 not_team: only to a phone of an active staff member. */
  test: defineRoute({
    ...manage,
    method: 'POST',
    path: `${BASE}/:id/test`,
    params,
    body: automationTestSchema,
    response: automationTestedSchema,
  }),
  runs: defineRoute({
    ...manage,
    method: 'GET',
    path: `${BASE}/:id/runs`,
    params,
    query: automationRunsQuerySchema,
    response: automationRunsSchema,
  }),
  contactOpen: defineRoute({
    ...chat,
    method: 'GET',
    path: `${BASE}/contacts/:contactId`,
    params: contact,
    response: automationContactOpenSchema,
  }),
  /** the staff stop for one client: ends every open run of the contact; audited. */
  contactStop: defineRoute({
    ...chat,
    method: 'POST',
    path: `${BASE}/contacts/:contactId/stop`,
    params: contact,
    response: automationContactStoppedSchema,
  }),
};
