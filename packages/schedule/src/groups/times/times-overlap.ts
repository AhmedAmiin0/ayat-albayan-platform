import { DAY_MS, MINUTE_MS, minutesOfHhmm } from '@ab/time';
import type { GroupTimes } from './times.schemas';

const DAY_MIN = DAY_MS / MINUTE_MS;
const WEEK_MIN = 7 * DAY_MIN;

/**
 * A lesson over midnight may run into the group's lesson of the next day. By the wall clock of any
 * week, so before a first day is chosen; groupPlan answers for the dates themselves.
 */
export function timesOverlap(times: GroupTimes, durationMin: number): boolean {
  const starts = times
    .map(({ weekday, startTimeLocal }) => weekday * DAY_MIN + minutesOfHhmm(startTimeLocal))
    .sort((a, b) => a - b);
  const inNextWeek = starts.slice(0, 1).map((start) => start + WEEK_MIN);
  const nextStarts = [...starts.slice(1), ...inNextWeek];
  return nextStarts.some((next, i) => next - (starts[i] ?? next) < durationMin);
}
