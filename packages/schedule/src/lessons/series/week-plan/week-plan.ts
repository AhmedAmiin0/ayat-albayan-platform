import { addCalendarDays, minutesOfHhmm, weekdayOfDate, zonedInstant } from '@ab/time';
import { z } from 'zod';
import type { TimeGroup } from '../day-times';
import { PARTS_OF_DAY, partOfDaySchema, type PartOfDay } from './week-plan.schemas';
import type {
  CourseDate,
  CourseDatesInput,
  DayPick,
  OpenPartInput,
  TimeStatus,
  ToggleResult,
  WeekTime,
  WeekTimesInput,
} from './week-plan.types';

// The lesson-days picker's pure rules (docs/75): days of a weekly course, each with its own time
// on the course zone's wall clock, and the course's N lesson dates from them.

const minuteOfDay = z.int().min(0).max(1439);

/** First minute of each part; night also holds 00:00–04:59 (docs/75 call 3). */
export const PART_OF_DAY = z.record(partOfDaySchema, minuteOfDay).readonly().decode({
  morning: 300,
  afternoon: 720,
  evening: 1020,
  night: 1320,
});

export const partOfDay = (time: string): PartOfDay => {
  const minute = minutesOfHhmm(time);
  return PARTS_OF_DAY.findLast((part) => PART_OF_DAY[part] <= minute) ?? 'night';
};

/** The academy week starts on Saturday. */
const weekOrder = (day: DayPick): number => (day.weekday + 1) % 7;
const inWeekOrder = (days: readonly DayPick[]): DayPick[] =>
  days.slice().sort((a, b) => weekOrder(a) - weekOrder(b));

/** A picked day is dropped; past the plan's days a week a tap is refused, never a swap. */
export function toggleDay(days: readonly DayPick[], weekday: number, most: number): ToggleResult {
  const isPicked = days.some((day) => day.weekday === weekday);
  if (isPicked) return { days: inWeekOrder(days.filter((day) => day.weekday !== weekday)) };
  return days.length >= most
    ? { days: [...days], refused: 'most' }
    : { days: inWeekOrder([...days, { weekday, time: null }]) };
}

export const setDayTime = (days: readonly DayPick[], weekday: number, time: string): DayPick[] =>
  days.map((day) => (day.weekday === weekday ? { weekday, time } : day));

function statusOf(isPicked: boolean, busyOn: readonly string[]): TimeStatus {
  if (isPicked) return 'picked';
  return busyOn.length > 0 ? 'busy' : 'free';
}

/** A picked time stays picked when busy: the admin may book over a clash, seen at review. */
export function weekTimes({ times, picked, span }: WeekTimesInput): WeekTime[] {
  const inSpan = (date: string): boolean => span.from <= date && date <= span.to;
  return times.map(({ time, busy }) => {
    const busyOn = busy.map((entry) => entry.date).filter((date) => inSpan(date));
    return { time, part: partOfDay(time), status: statusOf(time === picked, busyOn), busyOn };
  });
}

function lessonsOn(date: string, groups: readonly TimeGroup[], tz: string): CourseDate[] {
  const weekday = weekdayOfDate(date);
  return groups
    .filter((group) => group.byday.includes(weekday))
    .map((group) => group.startTimeLocal)
    .slice().sort((a, b) => a.localeCompare(b))
    .map((time) => ({ date, weekday, time, startsAt: zonedInstant(date, time, tz) }));
}

/** Counted like courseEndsOn, so the last date is the rules' ends_on. */
export function courseDates(input: CourseDatesInput): CourseDate[] {
  const { groups, startsOn, lessonsTotal, tz } = input;
  const hasDays = groups.some((group) => group.byday.length > 0);
  if (!hasDays || lessonsTotal < 1) return [];
  const out: CourseDate[] = [];
  for (let date = startsOn; out.length < lessonsTotal; date = addCalendarDays(date, 1)) {
    out.push(...lessonsOn(date, groups, tz));
  }
  return out.slice(0, lessonsTotal);
}

/** The time that opens a part: the day's own, the course's usual, then the first picked day's. */
function knownTime({ usual, days, weekday }: OpenPartInput): string | undefined {
  const own = days.filter((day) => day.weekday === weekday).map((day) => day.time);
  return [...own, usual, ...days.map((day) => day.time)].find((time) => time !== null);
}

/** The one part open by default: from a known time, else the first part with a free time. */
export function openPart(input: OpenPartInput): PartOfDay {
  const known = knownTime(input);
  if (known !== undefined) return partOfDay(known);
  const free = input.times.filter((t) => t.busy.length === 0).map((t) => partOfDay(t.time));
  return PARTS_OF_DAY.find((part) => free.includes(part)) ?? 'morning';
}
