import type { LessonView, TimeEditMode } from '@ab/schedule';
import { zonedPartsIn } from '@ab/time';
import { t } from '@ab/web-kit';
import type { Change, TimeChoice } from '@/features/teaching/schedule/edit-time/edit-time';
import {
  moveDays,
  startsAtOf,
  timesFor,
  validLength,
  willNotify,
} from '@/features/teaching/schedule/edit-time/edit-time';
import { lockedText } from '@/features/teaching/schedule/edit-time/edit-time-text';
import type { FieldState } from '@/features/teaching/schedule/edit-time/EditTimeFields';
import { durationMin } from '@/features/teaching/schedule/lesson/lessons';
import type { PayoutLock, SubmitState } from './EditTimeForm.types';

/** The clash notice's wording when overriding an in-place edit. */
export const OVERRIDE_LABELS = {
  override: t.lessons.timeEdit.overrideEdit,
  reason: t.lessons.timeEdit.overrideReasonEdit,
};

export const formTitle = (mode: TimeEditMode): string =>
  mode === 'correct' ? t.lessons.timeEdit.correctTitle : t.lessons.timeEdit.title;

export const storedTime = (lesson: LessonView) => ({
  startsAt: lesson.starts_at,
  durationMin: durationMin(lesson),
});

/** The stored start as the teacher's wall clock, and no reason yet. */
export function initialFields(lesson: LessonView): FieldState {
  const start = zonedPartsIn(new Date(lesson.starts_at), lesson.teacher.tz);
  return { date: start.date, time: start.time, durationMin: durationMin(lesson), reason: '' };
}

/** The lesson's calendar day in the teacher's and every student's zone. */
export function sameDayZones(lesson: LessonView) {
  const zones = [...new Set([lesson.teacher.tz, ...lesson.students.map((s) => s.tz)])];
  return zones.map((tz) => ({ tz, date: zonedPartsIn(new Date(lesson.starts_at), tz).date }));
}

export const studentNames = (lesson: LessonView): Record<string, string> =>
  Object.fromEntries(lesson.students.map((s) => [s.id, s.name]));

/** A correction must say why; a move need not. */
export const lacksReason = (mode: TimeEditMode, reason: string): boolean =>
  mode === 'correct' && !reason.trim();

export const hasChange = (change: Change): boolean => change.start || change.duration;

/** A closed payout month refuses a length change: its notice, or null when nothing is locked. */
export const lockNotice = (lock: PayoutLock | null, change: Change): string | null =>
  lock !== null && change.duration ? lockedText(lock) : null;

export const submitBlocked = (s: SubmitState): boolean =>
  !s.changed || !validLength(s.durationMin) || s.stale || s.locked || s.pending;

interface ViewInput {
  mode: TimeEditMode;
  choice: TimeChoice;
  change: Change;
  now: Date;
}

/** What the form shows for the picked time: its title, choices and the change to confirm. */
export function formView(lesson: LessonView, { mode, choice, change, now }: ViewInput) {
  return {
    title: formTitle(mode),
    names: studentNames(lesson),
    times: timesFor(mode, choice, { now, sameDay: sameDayZones(lesson) }),
    days: moveDays(now, choice.tz),
    next: { startsAt: startsAtOf(choice), durationMin: choice.durationMin },
    canNotify: willNotify(mode, change, { ...choice, now }),
  };
}
