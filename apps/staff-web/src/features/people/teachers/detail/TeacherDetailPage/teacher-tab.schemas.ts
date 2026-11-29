import { z } from 'zod';

export const TEACHER_TABS = ['data', 'availability', 'timeoff', 'students', 'activity'] as const;
export const teacherTabSchema = z.enum(TEACHER_TABS);
export type TeacherTab = z.infer<typeof teacherTabSchema>;

/** `?tab=`; availability is the default and has no `?tab=`, anything else is dropped. */
export const teacherTabSearch = z.object({
  tab: teacherTabSchema.optional().catch(undefined),
});
export type TeacherTabSearch = z.infer<typeof teacherTabSearch>;
