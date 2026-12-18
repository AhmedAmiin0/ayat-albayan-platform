import { z } from 'zod';

/** What a selected bubble is, for copying: a note is the team's own and never leaves the inbox. */
export const COPY_MESSAGE_KINDS = ['text', 'media', 'note'] as const;
export const copyMessageKindSchema = z.enum(COPY_MESSAGE_KINDS);
export type CopyMessageKind = z.infer<typeof copyMessageKindSchema>;
