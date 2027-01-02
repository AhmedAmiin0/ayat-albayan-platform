import { z } from 'zod';

/** The student to take off a shared course first, from which lesson (null: resume it first). */
export const courseTieSchema = z.object({ student: z.string(), startsAt: z.string().nullable() });
export type CourseTie = z.infer<typeof courseTieSchema>;
