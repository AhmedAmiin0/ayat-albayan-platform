import { defineRoute } from '@ab/core';
import {
  crmSectionParamsSchema,
  crmSectionSaveSchema,
  crmSectionsViewSchema,
} from './crm-sections.schemas';

/** docs/77 §5: the the communication sections page switches. Turning a section off never deletes data. */
export const crmSectionRoutes = {
  view: defineRoute({
    method: 'GET',
    path: '/admin/crm/sections',
    response: crmSectionsViewSchema,
    permissions: ['settings.read'],
    tags: ['settings'],
  }),
  /** 200 with the whole view; 409 crm_channel_not_connected turning on an unconnected channel. */
  save: defineRoute({
    method: 'PUT',
    path: '/admin/crm/sections/:section',
    params: crmSectionParamsSchema,
    body: crmSectionSaveSchema,
    response: crmSectionsViewSchema,
    permissions: ['settings.write'],
    tags: ['settings'],
  }),
};
