import {
  conversationChannelSchema,
  conversationStatusSchema,
  messageDirectionSchema,
} from '@ab/catalog';
import { id, instant } from '@ab/core';
import { z } from 'zod';
import { threadKeySchema } from '../../../thread-ref';
import { messageNoteSchema } from '../../../thread-reads/thread-view.schemas';
import { inboxTabSchema } from '../inbox-tabs';
import { crmInboxPersonSchema, crmInboxPreviewQuerySchema } from './inbox-state.schemas';

const CRM_INBOX_PAGE_MAX = 100;

/**
 * GET /crm/inbox/conversations: one tab of the viewer's visible chats, newest message first,
 * keyset-paged by the opaque `cursor` the previous page returned.
 */
export const crmInboxListQuerySchema = crmInboxPreviewQuerySchema.extend({
  tab: inboxTabSchema,
  status: conversationStatusSchema.optional(),
  assignee: id().optional(),
  channel: conversationChannelSchema.optional(),
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(CRM_INBOX_PAGE_MAX).default(50),
});
export type CrmInboxListQuery = z.output<typeof crmInboxListQuerySchema>;

/**
 * One chat of the list. `thread` is the key the chat opens by: the phone for staff, the opaque
 * ref for a teacher, who never sees a number. `display_name` null = an unknown number.
 */
export const crmInboxRowSchema = z.object({
  conversation_id: id(),
  thread: threadKeySchema,
  channel: conversationChannelSchema,
  status: conversationStatusSchema,
  assignee: crmInboxPersonSchema.nullable(),
  /** Teachers only, as in the chat's state: a colleague holds it, whom she may not know. */
  held: z.boolean().optional(),
  snoozed_until: instant.nullable(),
  last_message_at: instant,
  my_unread: z.number().int().nonnegative(),
  display_name: z.string().nullable(),
  /** The last message's text as today's list shows it; null for a file with no caption. */
  last_preview: z.string().nullable(),
  /**
   * What the client words the last message from, as the chats list does (media label, template
   * name, note, «you»). Optional: an older server sends none of them.
   */
  last_direction: messageDirectionSchema.optional(),
  last_media_mime: z.string().nullable().optional(),
  last_template_key: z.string().nullable().optional(),
  last_note: messageNoteSchema.nullable().optional(),
  last_unsupported: z.boolean().optional(),
});
export type CrmInboxRow = z.infer<typeof crmInboxRowSchema>;

export const crmInboxPageSchema = z.object({
  items: z.array(crmInboxRowSchema),
  next_cursor: z.string().nullable(),
  server_now: instant,
});
export type CrmInboxPage = z.infer<typeof crmInboxPageSchema>;
