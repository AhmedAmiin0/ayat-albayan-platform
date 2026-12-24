import type { CancelBody, CoverLesson, RescheduleBody } from './stand-in.types';

/** The same hour with another teacher, for this lesson only; refused with STAND_IN_ERRORS. */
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

/** The teacher's, so it never counts for the student; `reason` is hr.standIn.cancelReason. */
export const leaveCancelBody = (reason: string): CancelBody => ({
  scope: 'one',
  by: 'teacher',
  reason,
});
