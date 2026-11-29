import { lessonStatusSchema, type LessonStatus } from '@ab/catalog';
import { z } from 'zod';
import {
  teacherLessonKindSchema,
  type TeacherLessonKind,
  type TeacherLessonTotals,
} from './teacher-overview.schemas';

/** The kind a lesson's status counts as; null while still open (not closed yet) or moved away. */
const KIND_OF_STATUS = z
  .record(lessonStatusSchema, teacherLessonKindSchema.nullable())
  .readonly()
  .decode({
    scheduled: null,
    confirmed: null,
    completed: 'held',
    late: 'held',
    excused: 'other',
    no_show: 'student_absent',
    cancelled_by_teacher: 'cancelled_by_teacher',
    cancelled_by_admin: 'cancelled_by_admin',
    rescheduled: null,
  });

export function teacherLessonKind(status: LessonStatus): TeacherLessonKind | null {
  return KIND_OF_STATUS[status];
}

/** How many lessons of each kind (open and moved ones not counted). */
export function teacherLessonTotals(statuses: readonly LessonStatus[]): TeacherLessonTotals {
  const totals: TeacherLessonTotals = {
    held: 0,
    student_absent: 0,
    cancelled_by_teacher: 0,
    cancelled_by_admin: 0,
    other: 0,
  };
  for (const status of statuses) {
    const kind = teacherLessonKind(status);
    if (kind) totals[kind] += 1;
  }
  return totals;
}
