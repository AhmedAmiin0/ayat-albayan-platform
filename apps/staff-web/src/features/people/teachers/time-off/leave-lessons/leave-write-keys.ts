import { TEACHER_LESSON_WRITE_KEYS, timeOffStaleKeys } from '@ab/client-core';
import { timeOffQuery } from '@/features/people/teachers/api';

/** With the part on, a write to days off also changes the open lessons and the schedule. */
export const leaveWriteKeys = (teacherId: string, on: boolean): (readonly unknown[])[] =>
  on
    ? [...timeOffStaleKeys(teacherId), ...TEACHER_LESSON_WRITE_KEYS]
    : [timeOffQuery(teacherId).queryKey];
