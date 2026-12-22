import { conversationChannelSchema, conversationStatusSchema } from '@ab/catalog';
import { id, instant, phoneE164 } from '@ab/core';
import { z } from 'zod';
import { crmInboxPersonSchema } from '../../inbox/contracts/inbox-state.schemas';
import { crmContactRowSchema, crmHandleSchema } from './contact-row.schemas';

/** Where the name comes from: an official record wins over a typed name (phase 1). */
export const CRM_NAME_SOURCES = ['guardian', 'teacher', 'lead', 'typed'] as const;
export const crmNameSourceSchema = z.enum(CRM_NAME_SOURCES);
export type CrmNameSource = z.infer<typeof crmNameSourceSchema>;

/** A chat of the contact; `status` is null while the inbox section is off. */
export const crmContactChatSchema = z.object({
  conversation_id: id(),
  channel: conversationChannelSchema,
  phone: z.string().nullable(),
  status: conversationStatusSchema.nullable(),
  assignee: crmInboxPersonSchema.nullable(),
});
export type CrmContactChat = z.infer<typeof crmContactChatSchema>;

export const crmContactNoteSchema = z.object({
  id: id(),
  body: z.string(),
  author: crmInboxPersonSchema,
  created_at: instant,
});
export type CrmContactNote = z.infer<typeof crmContactNoteSchema>;

export const crmContactValueSchema = z.object({ field_id: id(), value: z.string() });
export type CrmContactValue = z.infer<typeof crmContactValueSchema>;

/**
 * GET /crm/contacts/:id. `notes` is null while the inbox section is off (stored, not shown).
 * `student_ids` link to today's student pages.
 */
export const crmContactDetailSchema = crmContactRowSchema.extend({
  name_source: crmNameSourceSchema,
  values: z.array(crmContactValueSchema),
  chats: z.array(crmContactChatSchema),
  notes: z.array(crmContactNoteSchema).nullable(),
  student_ids: z.array(id()),
  server_now: instant,
});
export type CrmContactDetail = z.infer<typeof crmContactDetailSchema>;

const name = z.string().trim().min(1).max(200);

/** POST /crm/contacts: a number, a handle or both; nothing is sent and no lead is made. */
export const crmContactCreateSchema = z
  .object({
    name: name.optional(),
    phone: phoneE164.optional(),
    handles: z.array(crmHandleSchema).max(4).default([]),
    owner_id: id().optional(),
  })
  .refine((c) => c.phone !== undefined || c.handles.length > 0, { message: 'phone_or_handle' });
export type CrmContactCreate = z.output<typeof crmContactCreateSchema>;

/** PATCH /crm/contacts/:id: the typed name is kept only while no official record names it. */
export const crmContactEditSchema = z.object({
  name: name.nullable().optional(),
  add_handles: z.array(crmHandleSchema).max(4).default([]),
  remove_handles: z.array(crmHandleSchema).max(4).default([]),
});
export type CrmContactEdit = z.output<typeof crmContactEditSchema>;

export const crmContactValueParamsSchema = z.object({ id: id(), fieldId: id() });
/** PUT /crm/contacts/:id/fields/:fieldId: null clears; the field's kind checks the text. */
export const crmContactValueSetSchema = z.object({ value: z.string().max(500).nullable() });
export type CrmContactValueSet = z.infer<typeof crmContactValueSetSchema>;

export const crmContactTagParamsSchema = z.object({ id: id(), tagId: id() });
