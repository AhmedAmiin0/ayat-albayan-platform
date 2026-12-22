import { z } from 'zod';

/** The chat's own writes; claim and reopen may sit on the bar, the rest in its actions sheet. */
export const barActionSchema = z.enum(['claim', 'assign', 'snooze', 'close', 'reopen']);
export type BarAction = z.infer<typeof barActionSchema>;
