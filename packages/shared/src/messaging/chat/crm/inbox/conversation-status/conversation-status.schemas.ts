import { z } from 'zod';

/** What moves a conversation's status: a message either way, a staff action, the wake job. */
export const CONVERSATION_STATUS_EVENTS = [
  'inbound',
  'outbound',
  'close',
  'snooze',
  'reopen',
  'wake',
] as const;
export const conversationStatusEventKindSchema = z.enum(CONVERSATION_STATUS_EVENTS);
export type ConversationStatusEventKind = z.infer<typeof conversationStatusEventKindSchema>;
