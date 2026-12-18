import type { TimeGroup } from '../day-times';
import type { PartOfDay } from './week-plan.schemas';

/** A picked weekday (0 = Sunday ... 6 = Saturday) and its course-zone «HH:MM», null until set. */
export interface DayPick {
  weekday: number;
  time: string | null;
}

export interface ToggleResult {
  days: DayPick[];
  /** The plan's days a week are all picked: nothing was added or replaced. */
  refused?: 'most';
}

export interface BusyDate {
  date: string;
  kinds: readonly string[];
}

/** One time of one weekday as GET /booking/weekly-slots returns it; busy [] = free every week. */
export interface WeekTimeInput {
  time: string;
  busy: readonly BusyDate[];
}

export type TimeStatus = 'free' | 'picked' | 'busy';

export interface WeekTime {
  time: string;
  part: PartOfDay;
  status: TimeStatus;
  /** The busy dates inside the course span. */
  busyOn: string[];
}

export interface WeekTimesInput {
  times: readonly WeekTimeInput[];
  /** This weekday's picked time, or null. */
  picked: string | null;
  /** First and last lesson dates, inclusive: a clash past the course end does not count. */
  span: { from: string; to: string };
}

export interface CourseDatesInput {
  groups: readonly TimeGroup[];
  /** The first lesson's local date. */
  startsOn: string;
  lessonsTotal: number;
  /** The course zone the times are written in. */
  tz: string;
}

export interface CourseDate {
  date: string;
  weekday: number;
  time: string;
  startsAt: string;
}

export interface OpenPartInput {
  /** The course's time on a change or renewal, else null. */
  usual: string | null;
  days: readonly DayPick[];
  /** The weekday whose times are shown. */
  weekday: number;
  times: readonly WeekTimeInput[];
}
