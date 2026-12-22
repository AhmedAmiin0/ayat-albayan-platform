import { z } from 'zod';

/**
 * What moves a conversation's status: a message either way, a staff action, the wake job.
 * 'outbound' is a person's reply (created_by set); 'automated' a job's send (created_by null);
 * 'backdated' any message older than a day (history sync, CRM import); 'first_message' any
 * message but a fresh inbound one on a chat born closed that nobody closed (`closed_at` null: a
 * contact's chat row, migration 20261229000140); a fresh inbound message stays 'inbound'.
 */
export const CONVERSATION_STATUS_EVENTS = [
  'inbound',
  'outbound',
  'automated',
  'backdated',
  'first_message',
  'close',
  'snooze',
  'reopen',
  'wake',
] as const;
export const conversationStatusEventKindSchema = z.enum(CONVERSATION_STATUS_EVENTS);
export type ConversationStatusEventKind = z.infer<typeof conversationStatusEventKindSchema>;
