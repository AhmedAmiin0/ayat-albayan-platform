import { MINUTE_MS } from '@ab/time';
import { type Occurrence, type OccurrenceTiming, spansOverlap } from '../../engine';
import { type CourseDate, courseDates, type TimeGroup, timeGroups } from '../../lessons';
import type { GroupPlan, GroupPlanInput } from './group-plan.types';
import type { GroupTimes, PlanRefusal } from './times.schemas';

function groupsOf(times: GroupTimes): TimeGroup[] {
  const [first] = times;
  if (!first) return [];
  const byday = times.map((time) => time.weekday);
  return timeGroups({ byday, startTimeLocal: first.startTimeLocal, dayTimes: times });
}

function ruleOf(input: GroupPlanInput, group: TimeGroup, dates: CourseDate[]): OccurrenceTiming[] {
  const last = dates.findLast((date) => date.time === group.startTimeLocal);
  if (!last) return [];
  return [
    {
      byday: group.byday,
      start_time_local: group.startTimeLocal,
      duration_min: input.durationMin,
      tz: input.tz,
      starts_on: input.startsOn,
      ends_on: last.date,
    },
  ];
}

/**
 * Asked of the instants, not of the wall clock: where it jumps ahead at night, a late lesson ends
 * later by the clock and may run into the next day's.
 */
function refusalsOf(lessons: readonly Occurrence[]): PlanRefusal[] {
  const doMeet = lessons.some((lesson, i) =>
    lessons.slice(i + 1, i + 2).some((next) => spansOverlap(lesson, next)),
  );
  return doMeet ? ['day_times_overlap'] : [];
}

/** The rules and the lessons of a group: always the fixed number, whatever days it has. */
export function groupPlan(input: GroupPlanInput): GroupPlan {
  const { startsOn, meetings, tz } = input;
  const groups = groupsOf(input.times);
  const dates = courseDates({ groups, startsOn, lessonsTotal: meetings, tz });
  const lengthMs = input.durationMin * MINUTE_MS;
  const lessons = dates.map(({ startsAt }) => ({
    starts_at: new Date(startsAt),
    ends_at: new Date(Date.parse(startsAt) + lengthMs),
  }));
  return {
    rules: groups.flatMap((group) => ruleOf(input, group, dates)),
    lessons,
    refusals: refusalsOf(lessons),
  };
}

/** Until then the smallest size must be reached; after it the office decides, never a machine. */
export const decideBy = (firstLesson: Date, hoursBefore: number): Date =>
  new Date(firstLesson.getTime() - hoursBefore * 60 * MINUTE_MS);
