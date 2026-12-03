import { z } from 'zod';

export const STUDENT_TABS = [
  'course',
  'payments',
  'recordings',
  'data',
  'family',
  'chat',
  'activity',
] as const;
export const studentTabSchema = z.enum(STUDENT_TABS);
export type StudentTab = z.infer<typeof studentTabSchema>;

/** `?tab=`; the course tab is the default and has no `?tab=`, anything else is dropped. */
export const studentTabSearch = z.object({
  tab: studentTabSchema.optional().catch(undefined),
});
export type StudentTabSearch = z.infer<typeof studentTabSearch>;
