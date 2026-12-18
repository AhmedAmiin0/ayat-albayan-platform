import type { DayPick } from '@ab/schedule';

/** The picker's own state: each weekday with its time (null until picked) and the first day. */
export interface CoursePlan {
  days: DayPick[];
  /** YYYY-MM-DD in the course zone: no lesson before it. */
  start: string;
}

/** What the weekly read needs from the step. */
export interface WeeklyAsk {
  teacherId: string;
  tz: string;
  durationMin: number;
  lessonsTotal: number;
  exclude?: { course: string; studentIds: readonly string[] } | undefined;
}
