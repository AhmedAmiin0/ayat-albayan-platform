import type { LessonStatus } from '@ab/catalog';
import { teacherChangeRefusal, type LessonEvent, type TeacherChangeRefusal } from '@ab/schedule';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { conflict } from '@/common/http/errors';
import { invalidTransition } from '@/modules/teaching/lessons/status/transition';
import type { ConfirmOutcome } from './teacher-confirm.repo';

interface Lesson {
  status: LessonStatus;
  starts_at: string;
}
interface Change {
  now: Date;
  event: LessonEvent;
}

/** A closed lesson is 409 invalid_transition, a started one 409 lesson_started. */
const REFUSAL_ERRORS: Record<TeacherChangeRefusal, (l: Lesson, event: LessonEvent) => Error> = {
  closed: (l, event) => invalidTransition(l.status, event),
  started: () => conflict('lesson_started'),
};

/**
 * A teacher moves or cancels one OPEN lesson BEFORE it starts (docs/46 D3, docs/72 Part 7 item
 * 1). A completed lesson never reaches LessonCancelService's auto-held correction branch.
 */
export function assertTeacherMayChange(lesson: Lesson, { now, event }: Change): void {
  const refusal = teacherChangeRefusal(lesson, now);
  if (refusal) throw REFUSAL_ERRORS[refusal](lesson, event);
}

export function assertTeacherMayCancel(lesson: Lesson, now: Date): void {
  assertTeacherMayChange(lesson, { now, event: 'cancel_by_teacher' });
}

/** teacher_confirm_lesson's answer → the HTTP error (null: done). */
const CONFIRM_ERRORS: Record<ConfirmOutcome, (() => Error) | null> = {
  ok: null,
  not_found: () => new NotFoundException(),
  not_owner: () => new ForbiddenException(),
  closed: () => conflict('lesson_closed'),
  started: () => conflict('lesson_started'),
};

export function assertConfirmed(outcome: ConfirmOutcome): void {
  const error = CONFIRM_ERRORS[outcome];
  if (error) throw error();
}

const movedSince = (startsAt: string, expected: string | undefined): boolean =>
  expected !== undefined && Date.parse(expected) !== Date.parse(startsAt);

/**
 * docs/76 §5: an attend button names the time it asked about; a lesson moved since is never
 * confirmed by it (edit_lesson_time cleared the old confirmation on purpose).
 */
export function assertNotMoved(startsAt: string, expected: string | undefined): void {
  if (movedSince(startsAt, expected)) throw conflict('lesson_moved');
}
