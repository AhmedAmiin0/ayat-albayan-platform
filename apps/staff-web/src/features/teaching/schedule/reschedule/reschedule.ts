import { DURATIONS } from '@ab/catalog';
import { otherTimeBody } from '@ab/client-core';
import {
  shiftByday,
  type LessonView,
  type RescheduleRequest,
  type RescheduleScope as Scope,
} from '@ab/schedule';
import { ACADEMY_TZ } from '@ab/time';
import { ruleFromSlot } from '@/features/teaching/booking/draft/draft';
import { durationMin } from '@/features/teaching/schedule/lesson/lessons';

export interface RescheduleInput {
  lesson: LessonView;
  scope: Scope;
  /** The new start picked on the slot grid (UTC). */
  startsAt: string;
  /** Extra repeat days for scope `rule`; the new start's weekday is always included. */
  byday: readonly number[];
  /** Reason to move over conflicts (R-SCH-04). */
  override?: string | undefined;
  /** Reason for scope `one` (docs/47); the teacher reads it in the student file. */
  reason?: string | undefined;
  /** The leave whose page moves the lesson (docs/81 §5.3); scope `one` only. */
  timeOffId?: string | undefined;
}

/**
 * Whose free hours and whose rule: «this and later» from a stand-in's lesson keeps its regular
 * teacher (docs/81 §5.4), one lesson stays with who holds it.
 */
export const moveTeacher = (
  { teacher, regular_teacher }: Pick<LessonView, 'teacher' | 'regular_teacher'>,
  scope: Scope,
): LessonView['teacher'] => (scope === 'rule' ? (regular_teacher ?? teacher) : teacher);

/** A move's optional `reason` (docs/47): trimmed, and absent when empty. */
export function reasonPart(reason: string | undefined): { reason?: string } {
  const text = reason?.trim() ?? '';
  return text ? { reason: text } : {};
}

/** The family's zone: the (first) student's, so their wall clock stays fixed. */
export function familyTz(lesson: Pick<LessonView, 'students'>): string {
  // data default (docs/34 —): a lesson without students
  return lesson.students[0]?.tz ?? ACADEMY_TZ;
}

/**
 * A moved series' days before the admin touches them: the old rule's weekdays shifted as far as
 * this lesson moves (Sun+Wed, Wed → Thu = Mon+Thu), so a twice-a-week series stays twice a week.
 * Just the new slot's day when the lesson's rule days are unknown.
 */
export function seriesDays(
  lesson: Pick<LessonView, 'starts_at' | 'rule_byday' | 'students'>,
  startsAt: string,
): number[] {
  const tz = familyTz(lesson);
  const to = ruleFromSlot(startsAt, tz).weekday;
  const from = ruleFromSlot(lesson.starts_at, tz).weekday;
  return [...new Set([to, ...shiftByday({ byday: lesson.rule_byday ?? [], from, to })])].sort(
    (a, b) => a - b,
  );
}

const oneMove = ({ lesson, startsAt, timeOffId }: RescheduleInput) =>
  timeOffId === undefined
    ? { scope: 'one' as const, startsAt }
    : otherTimeBody({ lesson, startsAt, timeOffId });

/**
 * POST /lessons/:id/reschedule body (R-SCH-07): `one` moves this occurrence; `rule` ends the rule
 * and starts a new weekly one at the picked local day/time in the family zone. Null when the
 * lesson length is not a bookable duration (a new rule needs one).
 */
export function rescheduleBody(i: RescheduleInput): RescheduleRequest | null {
  const override = i.override ? { override: { reason: i.override } } : {};
  if (i.scope === 'one') {
    return { ...oneMove(i), ...override, ...reasonPart(i.reason) };
  }
  const length = DURATIONS.find((d) => d === durationMin(i.lesson));
  if (!length) return null;
  const tz = familyTz(i.lesson);
  const rule = ruleFromSlot(i.startsAt, tz);
  return {
    scope: 'rule',
    newRule: {
      teacherId: moveTeacher(i.lesson, 'rule').id,
      byday: [...new Set([rule.weekday, ...i.byday])].sort((a, b) => a - b),
      startTimeLocal: rule.startTimeLocal,
      tz,
      durationMin: length,
      startsOn: rule.startsOn,
    },
    ...override,
  };
}
