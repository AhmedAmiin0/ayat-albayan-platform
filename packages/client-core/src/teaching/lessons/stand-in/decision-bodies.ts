import type { CancelBody, LeaveChoiceInputs, RescheduleBody } from './stand-in.types';

/** What the sender saw: refused with 409 once the hour or the question is another one. */
const seenIn = ({ lesson, timeOffId }: LeaveChoiceInputs['keep']) => ({
  expectedStartsAt: lesson.starts_at,
  timeOffId,
});

/** The same hour with another teacher, for this lesson only; refused with STAND_IN_ERRORS. */
export const standInBody = (ask: LeaveChoiceInputs['stand_in']): RescheduleBody => ({
  scope: 'one',
  startsAt: ask.lesson.starts_at,
  teacherId: ask.teacherId,
  ...seenIn(ask),
});

export const otherTimeBody = (ask: LeaveChoiceInputs['move']): RescheduleBody => ({
  scope: 'one',
  startsAt: ask.startsAt,
  ...(ask.teacherId === undefined ? {} : { teacherId: ask.teacherId }),
  ...seenIn(ask),
});

/** The teacher's, so it never counts for the student; `reason` is hr.standIn.cancelReason. */
export const leaveCancelBody = ({
  reason,
  timeOffId,
}: LeaveChoiceInputs['cancel']): CancelBody => ({
  scope: 'one',
  by: 'teacher',
  reason,
  timeOffId,
});
