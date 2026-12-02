import type { Href } from 'expo-router';
import { z } from 'zod';

const enc = encodeURIComponent;

/** The teacher stacks that hold a report form or a recording, so each keeps its own copy. */
const teacherStack = z.enum(['today', 'reports', 'students']).catch('students');

/**
 * The files open in the stack they are opened from (`/teacher/<stack>/…`), so back returns to the
 * form or the recordings beneath; the admin's live in the students stack.
 */
export function lessonFilesHref(input: { lessonId: string; admin: boolean; at: string }): Href {
  const id = enc(input.lessonId);
  if (input.admin) return `/students/lesson-files/${id}`;
  return `/teacher/${teacherStack.parse(input.at.split('/')[2])}/lesson-files/${id}`;
}
