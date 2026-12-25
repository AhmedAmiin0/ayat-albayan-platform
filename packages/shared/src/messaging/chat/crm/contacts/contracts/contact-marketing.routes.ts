import { defineRoute } from '@ab/core';
import { crmContactParamsSchema as params } from './contact-row.schemas';
import {
  crmMarketingSetSchema,
  marketingStateSchema as state,
  meMarketingSetSchema,
} from './contact-marketing.schemas';

const PATH = '/crm/contacts/:id/marketing';
const tags = ['contacts'] as const;

/** A contact's marketing stop over all its phones; 404 while contacts are off. */
export const crmMarketingRoutes = {
  read: defineRoute({
    method: 'GET',
    path: PATH,
    params,
    response: state,
    permissions: ['contacts.read'],
    tags,
  }),
  /** 422 note_required: allowing again a person who stopped by themselves without a note. */
  write: defineRoute({
    method: 'PUT',
    path: PATH,
    params,
    body: crmMarketingSetSchema,
    response: state,
    permissions: ['contacts.edit'],
    tags,
  }),
};

const ME = { permissions: ['self.portal'], tags: ['me'] } as const;

/** The signed-in guardian's own phones; a student's own login is refused (403). */
export const meMarketingRoutes = {
  read: defineRoute({ ...ME, method: 'GET', path: '/me/marketing', response: state }),
  write: defineRoute({
    ...ME,
    method: 'PUT',
    path: '/me/marketing',
    body: meMarketingSetSchema,
    response: state,
  }),
};
