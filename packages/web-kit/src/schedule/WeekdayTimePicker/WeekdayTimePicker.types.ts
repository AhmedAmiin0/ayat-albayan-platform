import type { DayPick, PartOfDay } from '@ab/schedule';
import type { WeeklySlotsResponse } from '@ab/shared';
import type { DayTimeRowProps } from './DayTimeRow/DayTimeRow.types';
import type { DayStatus } from './DayToggles/DayToggles.types';
import type { LessonDatesProps } from './LessonDates/LessonDates.types';

/** GET …/weekly-slots as the screen's query holds it: kits never fetch. */
export interface WeeklyRead {
  data: WeeklySlotsResponse | undefined;
  isError: boolean;
  onRetry: () => void;
}

/** What the course fixes for its dates and clashes, in its own zone. */
export interface CourseFrame {
  tz: string;
  /** The first lesson's local date. */
  startsOn: string;
  lessonsTotal: number;
  /** The course's time on a change or renewal, else null (docs/75 call 3). */
  usual: string | null;
}

export interface WeekdayTimePickerProps {
  /** The picked weekdays, each with its course-zone «HH:MM» or null until a time is picked. */
  days: readonly DayPick[];
  onDays: (days: DayPick[]) => void;
  /** The plan's days a week: a tap past it is refused and said; null = any day. */
  most: number | null;
  read: WeeklyRead;
  course: CourseFrame;
  /** The assistant: a time busy in any course week cannot be picked (docs/16 decision 3). */
  blockBusy: boolean;
}

/** One picked day's row, as the picker renders it. */
export interface RowView {
  key: string;
  props: DayTimeRowProps;
}

/** What every row reads. */
export interface RowsContext {
  days: readonly DayPick[];
  read: WeeklySlotsResponse | undefined;
  course: CourseFrame;
  /** First and last lesson dates: a clash past the course end does not count. */
  span: { from: string; to: string };
  blockBusy: boolean;
  open: number | null;
  /** The part each day shows once the viewer chose one. */
  parts: Readonly<Partial<Record<number, PartOfDay>>>;
  /** Prefix of each day's radio group name. */
  name: string;
  viewerTz: string;
}

export interface WeekdayTimePickerView {
  weekdays: number[];
  toggle: (weekday: number) => void;
  hint: string;
  status: DayStatus | null;
  loading: boolean;
  failed: boolean;
  retry: () => void;
  rows: RowView[];
  lessons: LessonDatesProps;
  /** What the caller's next step still needs, or '' when nothing. */
  missing: string;
}

/** The two inputs the open-row rule reads. */
export interface OpenChange {
  before: readonly DayPick[];
  after: readonly DayPick[];
  weekday: number;
  open: number | null;
}

export interface MissingInput {
  days: readonly DayPick[];
  most: number | null;
  /** The assistant has a picked time busy in some week. */
  blocked: boolean;
}
