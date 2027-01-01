import { z } from 'zod';

/** What the last read of the money came to: only `current` figures can take a new payment. */
const READ_STATES = ['current', 'failed', 'offline', 'reading'] as const;
export const readStateSchema = z.enum(READ_STATES);
export type ReadState = z.infer<typeof readStateSchema>;

const FETCH_STATUSES = ['fetching', 'paused', 'idle'] as const;
export const fetchStatusSchema = z.enum(FETCH_STATUSES);

export const waitsSchema = z.object({
  /** The figures could not be read: a form offers to read them again. */
  unread: z.boolean(),
  reading: z.boolean(),
});
export type Waits = z.infer<typeof waitsSchema>;
