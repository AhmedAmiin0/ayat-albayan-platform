import type { TeacherChannelRow } from '@ab/shared';

/** One row per student: the list's key. */
export const keyOf = (r: TeacherChannelRow): string => r.student_id;
