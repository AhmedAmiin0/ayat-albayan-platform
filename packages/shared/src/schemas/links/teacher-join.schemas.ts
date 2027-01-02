import { instant } from '@ab/core';
import { z } from 'zod';

/** The signed teacher join token of api.ayatalbayan.com/join/<token> (opaque to clients). */
export const teacherJoinTokenSchema = z
  .string()
  .min(10)
  .max(100)
  .regex(/^[\w-]+\.[\w-]+$/);

export const teacherJoinWhere = z.enum(['classroom', 'external']);
export type TeacherJoinWhere = z.infer<typeof teacherJoinWhere>;

/**
 * Where the staff app takes a teacher who opened a join link: the lesson's room in the app, or
 * the lesson's own stored meeting link (`url`, http(s) only) for a lesson held elsewhere. With
 * `opens_at` the lesson is ours and its room opens then; `url` is its web page, which an app that
 * does not read the field opens. Of a meeting link, `url` is the meeting's web page.
 */
export const teacherJoinTargetSchema = z.discriminatedUnion('where', [
  z.object({ where: z.literal('classroom'), lesson_id: z.uuid(), url: z.null() }),
  z.object({
    where: z.literal('external'),
    lesson_id: z.uuid(),
    url: z.url({ protocol: /^https?$/ }),
    opens_at: instant.optional(),
  }),
]);
export type TeacherJoinTarget = z.infer<typeof teacherJoinTargetSchema>;
