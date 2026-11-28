import type { Gender, Program } from '@ab/catalog';
import type { LessonView, OverviewTeacher, OverviewTimeOff, Span } from '@ab/schedule';
import type { Range } from '@/features/people/teachers';

export interface TeacherFilter {
  program?: Program | undefined;
  gender?: Gender | undefined;
  /** Picked teachers; empty or undefined = everyone. */
  ids?: readonly string[] | undefined;
}

export interface BoardRow {
  teacher: OverviewTeacher;
  /** Viewer's day → that day's lessons by start time. */
  days: Map<string, LessonView[]>;
  /** OverviewTeacher.avatar_url (set even with no lessons in the window); null = initials. */
  photo: string | null;
}

export interface ClipOptions {
  /** The viewer's day, in `tz` (the viewer's zone, useViewerTz()). */
  day: string;
  tz: string;
  /** Only what is left after this instant (epoch ms). */
  after?: number | undefined;
}

export interface TeacherDay {
  windows: Range[];
  off: Range[];
  /** The day's lessons as track ticks. */
  ticks: Range[];
  /** Bookable free gaps: from now on, at least 30 min. */
  gaps: Span[];
  freeMin: number;
  /** Time off covering the whole 08-24 track shows one note instead of the track. */
  dayOff: OverviewTimeOff | null;
}

export interface DayInput {
  day: string;
  /** That teacher's lessons shown on `day`. */
  lessons: readonly LessonView[];
  now: Date;
  /** The viewer's zone (useViewerTz()): `day` is a day of it. */
  tz: string;
}
