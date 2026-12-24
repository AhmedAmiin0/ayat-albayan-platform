import { calendarDaysBetween, localDateIn } from '@ab/time';
import type { LastDayState } from './last-day.schemas';
import type { AcademyClock, LastDay } from './last-day.types';

const stateOf = (daysLeft: number, warnFrom: number): LastDayState => {
  if (daysLeft < 0) return 'ended';
  return daysLeft <= warnFrom ? 'ending' : 'valid';
};

/**
 * Ending from the longest reminder on (the last day itself always is), ended from the day after
 * the last one, counted in the academy's days (docs/81 §6).
 */
export function lastDayState(
  lastDay: string | null,
  remindDays: readonly number[],
  { now, tz }: AcademyClock,
): LastDay {
  if (lastDay === null) return { state: 'valid', days_left: null };
  const days_left = calendarDaysBetween(localDateIn(now, tz), lastDay);
  return { state: stateOf(days_left, Math.max(0, ...remindDays)), days_left };
}
