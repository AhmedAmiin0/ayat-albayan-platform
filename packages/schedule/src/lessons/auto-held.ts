import type { LessonStatus } from '@ab/catalog';
import { isOpenLesson } from './state-machine';

// Lessons need no confirmation by default: while the setting lesson_confirmation_required is OFF,
// a lesson still scheduled / confirmed AUTO_HELD_GRACE_MS after its end counts as held
// (→ completed, audit reason AUTO_HELD_REASON, actor null). The job never looks further back
// than AUTO_HELD_MAX_AGE_MS, nor before the start of a student's current package.

const MINUTE = 60_000;
export const AUTO_HELD_GRACE_MS = 30 * MINUTE;
export const AUTO_HELD_MAX_AGE_MS = 14 * 24 * 60 * MINUTE;
/**
 * How long a lesson in a leave waits for the office's answer, and how late the job still settles
 * one answered «as usual» (docs/83-hr.md §5.2, §5.8).
 */
export const LEAVE_ANSWER_MAX_AGE_MS = 90 * 24 * 60 * MINUTE;
/** The audit `after.reason` of an automatic held mark, which also makes a lesson correctable. */
export const AUTO_HELD_REASON = 'auto_held';
/**
 * A correction's audit `after.reason`: an auto-held lesson marked cancelled by the teacher /
 * excused.
 */
export const AUTO_HELD_CORRECTION_REASON = 'auto_held_correction';

/** Lesson ends the job reads: [now − 14 days, now − grace] (lesson_outcome_grace_minutes). */
export function autoHeldWindow(
  now: Date,
  graceMs = AUTO_HELD_GRACE_MS,
): { from: Date; until: Date } {
  return {
    from: new Date(now.getTime() - AUTO_HELD_MAX_AGE_MS),
    until: new Date(now.getTime() - graceMs),
  };
}

export interface AutoHeldCandidate {
  status: LessonStatus;
  ends_at: string;
  /** Per student on the lesson: when their current package starts (null = none, e.g. a trial). */
  packageStarts: readonly (Date | null)[];
  /** Answered «as usual» in a leave: it may have waited for that answer past the 14 days. */
  keptInLeave?: boolean | undefined;
}

const isRipe = (endsAt: number, now: Date, graceMs: number): boolean =>
  endsAt <= autoHeldWindow(now, graceMs).until.getTime();

const isRecent = ({ ends_at, keptInLeave }: AutoHeldCandidate, now: Date): boolean => {
  const maxAgeMs = keptInLeave ? LEAVE_ANSWER_MAX_AGE_MS : AUTO_HELD_MAX_AGE_MS;
  return Date.parse(ends_at) >= now.getTime() - maxAgeMs;
};

const afterPackageStart =
  (endsAt: number) =>
  (start: Date | null): boolean =>
    start === null || endsAt >= start.getTime();

/** Due when still open, ended long enough and not too long ago, in every student's package. */
export function isAutoHeldDue(
  lesson: AutoHeldCandidate,
  now: Date,
  graceMs = AUTO_HELD_GRACE_MS,
): boolean {
  const endsAt = Date.parse(lesson.ends_at);
  return (
    isOpenLesson(lesson.status) &&
    isRipe(endsAt, now, graceMs) &&
    isRecent(lesson, now) &&
    lesson.packageStarts.every(afterPackageStart(endsAt))
  );
}

/** Shown only while settings.lesson_confirmation_required is on and status is `scheduled`. */
export function needsConfirmation(status: LessonStatus, required: boolean): boolean {
  return required && status === 'scheduled';
}
