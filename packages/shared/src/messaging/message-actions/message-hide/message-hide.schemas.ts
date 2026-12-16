import { id } from '@ab/core';
import { z } from 'zod';
import { threadKeySchema } from '../../chat/thread-ref';

/** One WhatsApp message of a chat: `:phone` its key (E.164, a teacher's ref), the id a uuid. */
export const messageHideParamsSchema = z.object({ phone: threadKeySchema, messageId: id() });
export type MessageHideParams = z.infer<typeof messageHideParamsSchema>;
