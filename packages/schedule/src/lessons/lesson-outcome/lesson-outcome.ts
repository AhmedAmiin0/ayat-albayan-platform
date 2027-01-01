import type { LessonStatus } from '@ab/catalog';
import { z } from 'zod';
import { AUTO_HELD_REASON } from '../auto-held';
import { OPEN_LESSON_STATUSES } from '../state-machine';

// A lesson the family did not confirm after the reminder is absent and counts as used: while
// settings.lesson_confirmation_required is ON, the job settles a lesson only once it ended plus
// the grace (settings.lesson_outcome_grace_minutes), and only one that ended after the cutoff
// (lesson_outcomes_since(), the deploy of migration 1000): never a retro change.

/** The audit `after.reason` of the job's no-show when the family never answered the reminder. */
export const AUTO_NO_SHOW_REASON = 'auto_no_show';
/** The audit `after.reason` of a staff outcome correction. */
export const OUTCOME_CORRECTION_REASON = 'outcome_correction';
/**
 * The audit `after.reason`s that keep a lesson correctable (LessonView.auto_held): the job's two
 * outcomes, and a staff correction (so a wrong pick can be corrected again).
 */
export const AUTO_OUTCOME_REASONS = [
  AUTO_HELD_REASON,
  AUTO_NO_SHOW_REASON,
  OUTCOME_CORRECTION_REASON,
] as const;

/** What staff may correct a lesson to, in button order. */
export const CORRECT_TO = [
  'completed',
  'no_show',
  'excused',
  'cancelled_by_teacher',
] as const satisfies readonly LessonStatus[];
export const correctToSchema = z.enum(CORRECT_TO);
export type CorrectTo = z.infer<typeof correctToSchema>;

/** no_show means reminded without a yes; unresolved stays needs confirmation for the assistant. */
export type OutcomeDecision = 'completed' | 'no_show' | 'unresolved' | 'wait' | 'skip';

export interface OutcomeLesson {
  status: LessonStatus;
  /** ISO instant (UTC or with an offset): times are compared as instants, never local clocks. */
  ends_at: string;
  /** The platform sent this lesson's family reminder (sent / delivered / read). */
  reminded: boolean;
}

export interface OutcomeClock {
  now: Date;
  graceMs: number;
  /** lesson_outcomes_since(): a lesson that ended before it is never touched. */
  since: Date;
}

type OpenStatus = 'scheduled' | 'confirmed';
const ON_OPEN: Record<OpenStatus, (reminded: boolean) => OutcomeDecision> = {
  confirmed: () => 'completed',
  scheduled: (reminded) => (reminded ? 'no_show' : 'unresolved'),
};

const OPEN: readonly LessonStatus[] = OPEN_LESSON_STATUSES;
const isOpen = (status: LessonStatus): status is OpenStatus => OPEN.includes(status);

/** `decide` only for a lesson still open that ended after the cutoff and is past its grace. */
export function outcomeWhenDue(
  lesson: Pick<OutcomeLesson, 'status' | 'ends_at'>,
  clock: OutcomeClock,
  decide: (status: OpenStatus) => OutcomeDecision,
): OutcomeDecision {
  const { status } = lesson;
  const endsAt = Date.parse(lesson.ends_at);
  if (!isOpen(status) || endsAt < clock.since.getTime()) return 'skip';
  return endsAt + clock.graceMs <= clock.now.getTime() ? decide(status) : 'wait';
}

/** Pure: which outcome the job writes for one lesson now (see OutcomeDecision). */
export function decideLessonOutcome(lesson: OutcomeLesson, clock: OutcomeClock): OutcomeDecision {
  return outcomeWhenDue(lesson, clock, (status) => ON_OPEN[status](lesson.reminded));
}

/** A lesson staff may correct: still open and ended, or settled by the job (auto). */
export interface CorrectableLesson {
  status: LessonStatus;
  ends_at: string;
  /** The job settled it and no report spoke since; undefined = unknown (the API decides). */
  auto?: boolean | undefined;
}

const isCorrectTo = (status: LessonStatus): status is CorrectTo =>
  (CORRECT_TO as readonly LessonStatus[]).includes(status);

/** Unknown (sales rows carry no flag): offered on the job's own outcomes, the API decides. */
const UNKNOWN_OFFERED: readonly LessonStatus[] = ['completed', 'no_show'];

const settledByJob = (lesson: CorrectableLesson): boolean =>
  lesson.auto === undefined
    ? UNKNOWN_OFFERED.includes(lesson.status)
    : lesson.auto && isCorrectTo(lesson.status);

const endedOpen = (lesson: CorrectableLesson, now: Date): boolean =>
  isOpen(lesson.status) && Date.parse(lesson.ends_at) <= now.getTime();

/** The statuses offered to correct to (never the current one); [] = no correction offered. */
export function correctionTargets(lesson: CorrectableLesson, now: Date): CorrectTo[] {
  const offered = endedOpen(lesson, now) || settledByJob(lesson);
  return offered ? CORRECT_TO.filter((to) => to !== lesson.status) : [];
}
