import { defineRoute } from '@ab/core';
import {
  crmBulkAssignSchema,
  crmBulkListSchema,
  crmBulkResultSchema as bulkResult,
  crmBulkTagSchema,
  crmMergeSchema,
} from './contact-bulk.schemas';
import {
  crmContactCreateSchema,
  crmContactDetailSchema as detail,
  crmContactEditSchema,
  crmContactTagParamsSchema,
  crmContactValueParamsSchema,
  crmContactValueSetSchema,
} from './contact-detail.schemas';
import {
  crmContactCountsSchema,
  crmContactListQuerySchema,
  crmContactPageSchema,
  crmContactParamsSchema as params,
  crmContactPeopleSchema,
} from './contact-row.schemas';

// docs/77-crm-contacts-plan Task 4: every route sits behind the contacts section (404 while off).
const ONE = '/crm/contacts/:id';
const tags = ['contacts'] as const;
const reader = { permissions: ['contacts.read'], tags } as const;
const editor = { permissions: ['contacts.edit'], tags } as const;

/** The reads (contacts.read); a contact the caller cannot see is 404, never 403. */
export const crmContactsReadRoutes = {
  list: defineRoute({
    method: 'GET',
    path: '/crm/contacts',
    query: crmContactListQuerySchema,
    response: crmContactPageSchema,
    ...reader,
  }),
  counts: defineRoute({
    method: 'GET',
    path: '/crm/contacts/counts',
    response: crmContactCountsSchema,
    ...reader,
  }),
  /** For the owner filter, assigning and the import's owner; never the inbox's team route. */
  people: defineRoute({
    method: 'GET',
    path: '/crm/contacts/people',
    response: crmContactPeopleSchema,
    ...reader,
  }),
  one: defineRoute({ method: 'GET', path: ONE, params, response: detail, ...reader }),
};

/** The writes on one contact (contacts.edit); none sends anything or makes a lead. */
export const crmContactsWriteRoutes = {
  /** 201; 409 handle_taken when another contact holds a handle. */
  create: defineRoute({
    method: 'POST',
    path: '/crm/contacts',
    body: crmContactCreateSchema,
    response: detail,
    ...editor,
  }),
  edit: defineRoute({
    method: 'PATCH',
    path: ONE,
    params,
    body: crmContactEditSchema,
    response: detail,
    ...editor,
  }),
  tag: defineRoute({
    method: 'POST',
    path: `${ONE}/tags/:tagId`,
    params: crmContactTagParamsSchema,
    response: 'empty',
    ...editor,
  }),
  untag: defineRoute({
    method: 'DELETE',
    path: `${ONE}/tags/:tagId`,
    params: crmContactTagParamsSchema,
    response: 'empty',
    ...editor,
  }),
  /** 200; 400 invalid_field_value when the text does not fit the field's kind. */
  value: defineRoute({
    method: 'PUT',
    path: `${ONE}/fields/:fieldId`,
    params: crmContactValueParamsSchema,
    body: crmContactValueSetSchema,
    response: 'empty',
    ...editor,
  }),
};

/** Many contacts at once: each id is checked; the answer lists done and skipped ids. */
export const crmContactsBulkRoutes = {
  tag: defineRoute({
    method: 'POST',
    path: '/crm/contacts/bulk/tag',
    body: crmBulkTagSchema,
    response: bulkResult,
    ...editor,
  }),
  untag: defineRoute({
    method: 'POST',
    path: '/crm/contacts/bulk/untag',
    body: crmBulkTagSchema,
    response: bulkResult,
    ...editor,
  }),
  /** Another person: inbox.assign; yourself: inbox.claim (unassigned chats only). */
  assign: defineRoute({
    method: 'POST',
    path: '/crm/contacts/bulk/assign',
    body: crmBulkAssignSchema,
    response: bulkResult,
    permissions: ['inbox.assign', 'inbox.claim'],
    tags,
  }),
  /** Today's chat-lists rules (inbox.lists, staff only). */
  list: defineRoute({
    method: 'POST',
    path: '/crm/contacts/bulk/list',
    body: crmBulkListSchema,
    response: bulkResult,
    permissions: ['inbox.lists'],
    tags,
  }),
  /** 200 with the merged id done, or skipped with its reason (two_guardians, two_teachers…). */
  merge: defineRoute({
    method: 'POST',
    path: '/crm/contacts/merge',
    body: crmMergeSchema,
    response: bulkResult,
    permissions: ['contacts.merge'],
    tags,
  }),
};
