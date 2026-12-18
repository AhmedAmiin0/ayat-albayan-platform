import { z } from 'zod';

/**
 * What moves a conversation's status: a message either way, a staff action, the wake job.
 * 'outbound' is a person's reply (created_by set); 'automated' a job's send (created_by null);
 * 'backdated' any message older than a day (history sync, CRM import).
 */
export const CONVERSATION_STATUS_EVENTS = [
  'inbound',
  'outbound',
  'automated',
  'backdated',
  'close',
  'snooze',
  'reopen',
  'wake',
] as const;
export const conversationStatusEventKindSchema = z.enum(CONVERSATION_STATUS_EVENTS);
export type ConversationStatusEventKind = z.infer<typeof conversationStatusEventKindSchema>;
