import { z } from 'zod';

/** What a screen part shows for its read: the data, the error with a retry, or loading. */
export const READ_STATES = ['error', 'loading', 'ready'] as const;
export const readStateSchema = z.enum(READ_STATES);
export type ReadState = z.infer<typeof readStateSchema>;
