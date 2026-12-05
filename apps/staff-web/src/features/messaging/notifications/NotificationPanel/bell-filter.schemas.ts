import { z } from 'zod';

export const BELL_FILTERS = ['all', 'unread'] as const;
export const bellFilterSchema = z.enum(BELL_FILTERS);
export type BellFilter = z.infer<typeof bellFilterSchema>;
