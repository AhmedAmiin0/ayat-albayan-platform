import type { CancelBody, CoverLesson, RescheduleBody } from './stand-in.types';

/** The same hour with another teacher, for this lesson only; the api answers 409 gender_rule. */
export const standInBody = (lesson: CoverLesson, teacherId: string): RescheduleBody => ({
  scope: 'one',
  startsAt: lesson.starts_at,
  teacherId,
});

export const otherTimeBody = (startsAt: string, teacherId?: string): RescheduleBody => ({
  scope: 'one',
  startsAt,
  ...(teacherId === undefined ? {} : { teacherId }),
});

/** By the office, so an approved leave never counts as the teacher's own cancelling. */
export const leaveCancelBody = (reason: string): CancelBody => ({
  scope: 'one',
  by: 'admin',
  reason,
});
