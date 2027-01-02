import { courseTieSchema, type CourseTie } from '@ab/schedule';
import { z } from 'zod';
import { ApiError } from '../../../core/http';
import type { SharedTexts } from './course-shared.types';

const sharedBody = courseTieSchema.extend({
  code: z.literal('course_unattributed'),
  student: z.string().min(1),
});

/** Who to take off, from which lesson, and what to do then (R-SCH-14). */
export function sharedTieText({ student, startsAt }: CourseTie, texts: SharedTexts): string {
  const line =
    startsAt === null
      ? texts.words.paused
      : texts.words.named.replace('{when}', texts.when(startsAt));
  return line.replaceAll('{student}', student);
}

/**
 * The text of a 409 course_unattributed that names the student; null for any other error, and for
 * one without a name, which the screen's own table of codes explains.
 */
export function sharedCourseText(error: unknown, texts: SharedTexts): string | null {
  const body = sharedBody.safeParse(error instanceof ApiError ? error.body : undefined);
  return body.success ? sharedTieText(body.data, texts) : null;
}
