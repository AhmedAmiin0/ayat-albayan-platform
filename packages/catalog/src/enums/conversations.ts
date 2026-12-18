import { z } from 'zod';

/** A conversation's channel (DB enum conversation_channel, docs/77 §4). */
export const CONVERSATION_CHANNELS = ['whatsapp', 'instagram', 'messenger'] as const;
export const conversationChannelSchema = z.enum(CONVERSATION_CHANNELS);
export type ConversationChannel = z.infer<typeof conversationChannelSchema>;

/** A conversation's status (DB enum conversation_status); phase 2 sets it. */
export const CONVERSATION_STATUSES = ['open', 'pending', 'snoozed', 'closed'] as const;
export const conversationStatusSchema = z.enum(CONVERSATION_STATUSES);
export type ConversationStatus = z.infer<typeof conversationStatusSchema>;
