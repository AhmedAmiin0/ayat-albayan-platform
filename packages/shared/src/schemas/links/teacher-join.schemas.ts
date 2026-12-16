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
 * the lesson's own stored meeting link (`url`, http(s) only) for a lesson held elsewhere.
 */
export const teacherJoinTargetSchema = z.discriminatedUnion('where', [
  z.object({ where: z.literal('classroom'), lesson_id: z.uuid(), url: z.null() }),
  z.object({
    where: z.literal('external'),
    lesson_id: z.uuid(),
    url: z.url({ protocol: /^https?$/ }),
  }),
]);
export type TeacherJoinTarget = z.infer<typeof teacherJoinTargetSchema>;
