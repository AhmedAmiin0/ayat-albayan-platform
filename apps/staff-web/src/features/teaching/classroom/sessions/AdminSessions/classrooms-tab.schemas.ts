import { z } from 'zod';

export const classroomsTabSchema = z.enum(['lessons', 'meetings']);
export type ClassroomsTab = z.infer<typeof classroomsTabSchema>;

/** `?tab=`; the lessons tab is the default and has no `?tab=`, anything else is dropped. */
export const classroomsTabSearch = z.object({
  tab: classroomsTabSchema.optional().catch(undefined),
});
