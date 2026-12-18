import type { CourseDate, DayPick } from '@ab/schedule';
import type { ClockCycle } from '@ab/time';

export interface DateLine {
  weekday: number;
  heading: string;
  dates: string;
  clash: string | null;
}

export interface LessonDatesView {
  title: string;
  lines: DateLine[];
}

export interface DatesInput {
  dates: readonly CourseDate[];
  days: readonly DayPick[];
  /** Per weekday, the dates its picked time clashes on. */
  busy: ReadonlyMap<number, readonly string[]>;
  cycle: ClockCycle;
}

export interface LessonDatesProps {
  view: LessonDatesView;
}
