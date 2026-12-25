import { id } from '@ab/core';
import { z } from 'zod';
import { originKindSchema } from '@/modules/messaging/whatsapp/sender/origin/origin.schemas';

/** An approved template with its values, a text, or a text with up to 3 buttons. */
export const chatContentSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('template'),
    key: z.string().min(1),
    params: z.record(z.string(), z.string()),
  }),
  z.object({ kind: z.literal('text'), body: z.string().trim().min(1).max(4096) }),
  z.object({
    kind: z.literal('buttons'),
    body: z.string().trim().min(1).max(1024),
    buttons: z.array(z.string().trim().min(1).max(20)).min(1).max(3),
  }),
]);
export type ChatContent = z.infer<typeof chatContentSchema>;

/** The line (and, in module mode, the number) the row leaves from. */
const senderSchema = z.object({
  line: z.enum(['chat', 'notifications']),
  numberId: id().optional(),
});

export const queueChatInputSchema = z.object({
  contactId: id(),
  sender: senderSchema,
  content: chatContentSchema,
  lane: z.enum(['slow']).nullable(),
  origin: z.object({ kind: originKindSchema, id: id() }),
  dedupKey: z.string().min(1).max(200),
  expiresAt: z.date().nullable(),
});
export type QueueChatInput = z.infer<typeof queueChatInputSchema>;

/** Why a message was not queued, by name. */
const CHAT_REFUSALS = [
  'window_closed',
  'opted_out',
  'no_number',
  'number_not_direct',
  'template_not_ready',
] as const;
export const chatRefusalSchema = z.enum(CHAT_REFUSALS);
export type ChatRefusal = z.infer<typeof chatRefusalSchema>;
