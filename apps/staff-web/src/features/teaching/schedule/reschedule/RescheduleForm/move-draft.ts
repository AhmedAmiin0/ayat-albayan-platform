import type { ApiIssue } from '@ab/core';
import type { LessonView, RescheduleRequest } from '@ab/schedule';
import { rescheduleBody, seriesDays } from '@/features/teaching/schedule/reschedule/reschedule';
import type { MoveDraft } from './RescheduleForm.types';

export const emptyMove = (): MoveDraft => ({
  scope: 'one',
  startsAt: '',
  byday: null,
  reason: '',
  override: '',
});

/** The series' days: the admin's pick, else the old rule's days shifted to the new slot. */
export const moveDays = (lesson: LessonView, draft: MoveDraft): number[] =>
  draft.byday ?? (draft.startsAt ? seriesDays(lesson, draft.startsAt) : []);

/** POST /lessons/:id/reschedule; null with no slot, or a new rule of no bookable length. */
export function moveBody(
  lesson: LessonView,
  draft: MoveDraft,
  timeOffId?: string,
): RescheduleRequest | null {
  const { scope, startsAt, reason } = draft;
  const override = draft.override || undefined;
  const byday = moveDays(lesson, draft);
  const move = { lesson, scope, startsAt, byday, override, reason, timeOffId };
  return startsAt ? rescheduleBody(move) : null;
}

/** A move that makes no body reads the generic error on the form line, as it always did. */
export const moveIssues =
  (lesson: LessonView) =>
  (draft: MoveDraft): ApiIssue[] =>
    moveBody(lesson, draft) === null ? [{ path: '', message: 'error', code: 'custom' }] : [];

/**
 * A course lesson's «this and later» is a change of the course's days (docs/75): it keeps each
 * day's time and the lesson count, which a rule move would drop. Its course, else null.
 */
export const courseChangeOf = (
  lesson: Pick<LessonView, 'course_subscription_id'>,
  scope: MoveDraft['scope'],
): string | null => (scope === 'rule' ? (lesson.course_subscription_id ?? null) : null);
