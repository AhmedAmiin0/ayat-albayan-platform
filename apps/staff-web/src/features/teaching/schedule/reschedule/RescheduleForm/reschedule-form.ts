import type { LessonView, RescheduleScope } from '@ab/schedule';
import { isMakeup, ruleFromSlot } from '@/features/teaching/booking';
import { seriesDays } from '@/features/teaching/schedule/reschedule/reschedule';
import type { DayChoice } from './RescheduleForm.types';

/** Untouched days (null) follow the old rule's days, shifted to the new slot. */
export function currentDays(
  lesson: LessonView,
  startsAt: string | null,
  picked: number[] | null,
): number[] {
  const shifted = startsAt ? seriesDays(lesson, startsAt) : [];
  return picked ?? shifted;
}

/** The repeat days a moved series offers: the new slot's day is fixed and always chosen. */
export function dayChoice(startsAt: string, tz: string, byday: readonly number[]): DayChoice {
  const fixed = ruleFromSlot(startsAt, tz).weekday;
  return { fixed, value: [...new Set([fixed, ...byday])] };
}

/** A whole series can move only from a rule, and never from a make-up lesson. */
export const seriesAllowed = (lesson: LessonView): boolean =>
  lesson.rule_id !== null && !isMakeup(lesson);

export const showsDays = (scope: RescheduleScope, startsAt: string | null): startsAt is string =>
  scope === 'rule' && startsAt !== null;
