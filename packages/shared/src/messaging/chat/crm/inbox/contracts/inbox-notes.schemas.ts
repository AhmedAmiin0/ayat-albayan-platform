import { id, instant } from '@ab/core';
import { z } from 'zod';
import { crmInboxPersonSchema } from './inbox-state.schemas';

export const CRM_NOTE_MAX = 4000;
export const CRM_NOTE_MENTIONS_MAX = 20;

/** An internal note: the team's own, never sent, forwarded or copied to the contact. */
export const crmInboxNoteSchema = z.object({
  id: id(),
  conversation_id: id(),
  author: crmInboxPersonSchema,
  body: z.string(),
  mentions: z.array(id()),
  created_at: instant,
  edited_at: instant.nullable(),
});
export type CrmInboxNote = z.infer<typeof crmInboxNoteSchema>;

export const crmInboxNotesSchema = z.object({ items: z.array(crmInboxNoteSchema) });
export type CrmInboxNotes = z.infer<typeof crmInboxNotesSchema>;

/** POST …/:id/notes: each mentioned person gets one bell row. */
export const crmInboxNoteAddSchema = z.object({
  body: z.string().trim().min(1).max(CRM_NOTE_MAX),
  mentions: z.array(id()).max(CRM_NOTE_MENTIONS_MAX),
});
export type CrmInboxNoteAdd = z.infer<typeof crmInboxNoteAddSchema>;
