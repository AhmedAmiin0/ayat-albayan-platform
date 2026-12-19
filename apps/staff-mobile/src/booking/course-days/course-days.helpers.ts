import type { WeeklySlotsInput } from '@ab/client-core';
import { type DayPick, wallParts } from '@ab/schedule';
import { inWeekOrder, prefillPicks, WEEKLY_SLOTS_MAX_WEEKS } from '@ab/shared';
import type { CoursePlan, WeeklyAsk } from './course-days.types';

// The picker works in weekdays and course-zone times; the flows keep their UTC picks (docs/75).

/** The picks back as weekdays and times; the start is the first pick's day, never before opens. */
export function coursePlanOf(picks: readonly string[], tz: string, opens: string): CoursePlan {
  const walls = picks.map((at) => wallParts(at, tz));
  const first = walls.map((wall) => wall.date).slice().sort()[0] ?? opens;
  return {
    days: inWeekOrder(walls.map(({ weekday, time }): DayPick => ({ weekday, time }))),
    start: first > opens ? first : opens,
  };
}

/** Each timed day's first lesson from the start, a time already passed a week on (prefillDays). */
export function planPicks(plan: CoursePlan, tz: string, now: string): string[] {
  const days = plan.days.flatMap(({ weekday, time }) =>
    time === null ? [] : [{ weekday, startTimeLocal: time }],
  );
  return prefillPicks({ days, from: plan.start, tz, now });
}

/** The first lesson's day: the earliest pick, or the start while nothing has a time. */
export const firstLessonOn = (picks: readonly string[], tz: string, start: string): string => {
  const [first] = picks;
  return first === undefined ? start : wallParts(first, tz).date;
};

const excludeQuery = (exclude: WeeklyAsk['exclude']) =>
  exclude ? { studentIds: exclude.studentIds.join(','), excludeCourse: exclude.course } : {};

/** GET weekly-slots from the start for as many weeks as one day a week would run (docs/75 §API). */
export function weeklyQuery(ask: WeeklyAsk, from: string): WeeklySlotsInput {
  const weeks = Math.min(Math.max(ask.lessonsTotal, 1), WEEKLY_SLOTS_MAX_WEEKS);
  const { teacherId, tz, durationMin } = ask;
  return { teacherId, tz, durationMin, from, weeks, ...excludeQuery(ask.exclude) };
}
