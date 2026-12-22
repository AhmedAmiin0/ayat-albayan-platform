import { conversationChannelSchema, LEAD_STATUSES, STUDENT_STATUSES } from '@ab/catalog';
import { id, instant } from '@ab/core';
import { z } from 'zod';
import { crmInboxPersonSchema } from '../../inbox/contracts/inbox-state.schemas';
import { bareHandle } from './handle-link';

/** The built-in views of the list, each with its count (docs/design/crm/Contacts.dc.html). */
export const CRM_CONTACT_VIEWS = ['all', 'leads', 'guardians', 'unowned'] as const;
export const crmContactViewSchema = z.enum(CRM_CONTACT_VIEWS);
export type CrmContactView = z.infer<typeof crmContactViewSchema>;

/** What a contact is, by its official links; «contact» = no linked record (an owner choice). */
export const CRM_CONTACT_TYPES = ['guardian', 'teacher', 'lead', 'contact'] as const;
export const crmContactTypeSchema = z.enum(CRM_CONTACT_TYPES);
export type CrmContactType = z.infer<typeof crmContactTypeSchema>;

/** The channels a handle can be typed for: Meta's ids never are handles (docs/77 §4). */
export const CRM_HANDLE_CHANNELS = ['instagram', 'messenger'] as const;
export const crmHandleChannelSchema = z.enum(CRM_HANDLE_CHANNELS);
export type CrmHandleChannel = z.infer<typeof crmHandleChannelSchema>;

/** A handle as stored: a profile link's handle, no «@», lower case, a-z 0-9 . _ - only. */
export const crmHandleSchema = z.object({
  channel: crmHandleChannelSchema,
  handle: z
    .string()
    .trim()
    .transform((h) => bareHandle(h).replace(/^@+/, '').toLowerCase())
    .pipe(
      z
        .string()
        .min(1)
        .max(100)
        .regex(/^[a-z0-9._-]+$/),
    ),
});
export type CrmHandle = z.infer<typeof crmHandleSchema>;

const stages = [
  ...LEAD_STATUSES.map((s) => `lead:${s}` as const),
  ...STUDENT_STATUSES.map((s) => `student:${s}` as const),
] as const;
/** Read only here: a lead's status, or a family's best student status (changing it: phase 5). */
export const crmContactStageSchema = z.enum(stages);
export type CrmContactStage = z.infer<typeof crmContactStageSchema>;

export const crmContactLinkIdsSchema = z.object({
  lead_id: id().nullable(),
  guardian_id: id().nullable(),
  teacher_id: id().nullable(),
});
export type CrmContactLinkIds = z.infer<typeof crmContactLinkIdsSchema>;

/** One person of the list. `phones` are E.164; the board masks them on screen. */
export const crmContactRowSchema = z.object({
  id: id(),
  name: z.string().nullable(),
  type: crmContactTypeSchema,
  links: crmContactLinkIdsSchema,
  phones: z.array(z.string()),
  handles: z.array(crmHandleSchema),
  channels: z.array(conversationChannelSchema),
  stage: crmContactStageSchema.nullable(),
  student_code: z.string().nullable(),
  tag_ids: z.array(id()),
  owner: crmInboxPersonSchema.nullable(),
  last_contact_at: instant.nullable(),
});
export type CrmContactRow = z.infer<typeof crmContactRowSchema>;

export const CRM_CONTACTS_PAGE_SIZE = 25;

/** The list's filters, kept whole by a saved view (contact-views.schemas.ts). */
export const crmContactFilterShape = {
  view: crmContactViewSchema.default('all'),
  q: z.string().trim().max(100).optional(),
  tag: id().optional(),
  channel: conversationChannelSchema.optional(),
  stage: crmContactStageSchema.optional(),
  owner: id().optional(),
  field: id().optional(),
  value: z.string().trim().min(1).max(500).optional(),
};

/** GET /crm/contacts: one keyset page; `cursor` is the opaque `next_cursor` of the last page. */
export const crmContactListQuerySchema = z.object({
  ...crmContactFilterShape,
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(CRM_CONTACTS_PAGE_SIZE),
});
export type CrmContactListQuery = z.output<typeof crmContactListQuerySchema>;

export const crmContactPageSchema = z.object({
  items: z.array(crmContactRowSchema),
  next_cursor: z.string().nullable(),
  server_now: instant,
});
export type CrmContactPage = z.infer<typeof crmContactPageSchema>;

export const crmContactCountsSchema = z.record(crmContactViewSchema, z.number().int().min(0));
export type CrmContactCounts = z.infer<typeof crmContactCountsSchema>;

export const crmContactParamsSchema = z.object({ id: id() });

/** GET /crm/contacts/people: the enabled admins and salespeople, who may own a contact. */
export const crmContactPeopleSchema = z.object({ items: z.array(crmInboxPersonSchema) });
export type CrmContactPeople = z.infer<typeof crmContactPeopleSchema>;
