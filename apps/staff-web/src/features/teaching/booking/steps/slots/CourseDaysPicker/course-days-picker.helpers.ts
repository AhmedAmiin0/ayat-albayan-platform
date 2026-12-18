import { wallParts, type DayPick } from '@ab/schedule';
import { inWeekOrder, prefillDays, WEEKLY_SLOTS_MAX_WEEKS, type PrefilledPick } from '@ab/shared';
import type { WeeklySlotsInput } from '@ab/client-core';
import type {
  CourseDaysFrame,
  CoursePlan,
  PickerState,
  WeeklyAsk,
} from './CourseDaysPicker.types';

// The course days picker's pure side: its state from the draft's plan, and the plan from it.

const later = (a: string, b: string): string => (a > b ? a : b);

/** No start date before the server's today, nor before a renewal's opening day. */
export const floorOf = (frame: CourseDaysFrame, today: string): string =>
  later(frame.earliest ?? today, today);

const timeOf = (at: string, tz: string, prefilled: readonly PrefilledPick[]): string =>
  prefilled.find((p) => p.at === at)?.startTimeLocal ?? wallParts(at, tz).time;

/** The plan's days, each at its own time, and its first lesson's date as the start. */
export function stateOf(plan: CoursePlan, frame: CourseDaysFrame, floor: string): PickerState {
  const { tz } = frame;
  const days = plan.picks.map((at) => ({
    weekday: wallParts(at, tz).weekday,
    time: timeOf(at, tz, plan.prefilled),
  }));
  const [first] = plan.picks.toSorted();
  const start = first === undefined ? (frame.opensOn ?? floor) : wallParts(first, tz).date;
  return { startsOn: later(start, floor), days: inWeekOrder(days) };
}

const timed = ({ weekday, time }: DayPick) =>
  time === null ? [] : [{ weekday, startTimeLocal: time }];

/** Each day on its first date from the start, after the server's «now»; none until all timed. */
export function planOf(state: PickerState, tz: string, now: Date): CoursePlan {
  const days = state.days.flatMap(timed);
  if (days.length === 0 || days.length < state.days.length) return { picks: [], prefilled: [] };
  const from = state.startsOn;
  const prefilled = prefillDays({ days, from, tz, now: now.toISOString() });
  return { picks: prefilled.map((p) => p.at), prefilled };
}

/** The longest the course runs at one day a week, so adding a day needs no new read (docs/75). */
export const weeksOf = (lessonsTotal: number): number =>
  Math.min(Math.max(lessonsTotal, 1), WEEKLY_SLOTS_MAX_WEEKS);

export function weeklyInput(
  ask: WeeklyAsk,
  frame: CourseDaysFrame,
  from: string,
): WeeklySlotsInput {
  const studentIds = ask.studentIds.length > 0 ? ask.studentIds.join(',') : undefined;
  return {
    teacherId: ask.teacherId,
    durationMin: ask.durationMin,
    studentIds,
    excludeCourse: ask.excludeCourse,
    tz: frame.tz,
    from,
    weeks: weeksOf(frame.lessonsTotal),
  };
}
