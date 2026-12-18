import type { Glyph, Tone } from '@ab/money';
import type { CourseDate, DayPick, WeekTimeInput } from '@ab/schedule';
import type { WeeklySlotsResponse } from '@ab/shared';
import type { ClockCycle } from '@ab/time';
import type { ViewerClock } from '../../../../lib/time/slots/slot-text';

/** The screen's GET /booking/weekly-slots: the kit never fetches. */
export interface WeeklyRead {
  /** undefined while it loads. */
  data: WeeklySlotsResponse | undefined;
  failed: boolean;
  retry: () => void;
}

/** The course the days are picked for. */
export interface CourseFrame {
  /** The course zone: the weekdays and the times are its wall clock. */
  tz: string;
  /** The first lesson's earliest local date. */
  startsOn: string;
  lessonsTotal: number;
}

export interface PickerNext {
  label: string;
  onPress: () => void;
}

export interface WeekdayTimePickerProps {
  /** Each picked weekday with its course-zone time, null until one is picked. */
  days: readonly DayPick[];
  onChange: (days: DayPick[]) => void;
  /** The plan's days a week: a day past it is refused; null = up to seven. */
  most: number | null;
  read: WeeklyRead;
  course: CourseFrame;
  /** The viewer's zone and 12 / 24 h clock. */
  viewer: ViewerClock;
  /** Sales may not pick a time busy in some week; the admin may, the clash checked at review. */
  blockBusy: boolean;
  /** The course's time on a change or a renewal: its part of the day opens first. */
  usual: string | null;
  next: PickerNext;
}

/** The first and the last lesson dates, both included. */
export interface DateSpan {
  from: string;
  to: string;
}

/** What every day's row and time sheet share. */
export interface RowContext {
  tz: string;
  teacherTz: string | null;
  viewer: ViewerClock;
  blockBusy: boolean;
  usual: string | null;
  days: readonly DayPick[];
  span: DateSpan;
  loading: boolean;
}

/** One picked day: the read's times of its weekday and its first lesson date. */
export interface DayRow {
  pick: DayPick;
  times: readonly WeekTimeInput[];
  firstDate: string | null;
}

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

/** Whether next opens and the line that says what is missing. */
export interface NextGate {
  ready: boolean;
  reason: string | null;
  tone: Extract<Tone, 'act' | 'bad'>;
}

export interface GateInput {
  count: number;
  most: number | null;
  /** Picked days with no time yet. */
  missing: number;
  /** Some picked time is busy in some week of the course. */
  busy: boolean;
  blockBusy: boolean;
  loading: boolean;
}

export interface PickerPlan {
  rows: DayRow[];
  ctx: RowContext;
  fewer: string | null;
  dates: LessonDatesView | null;
  gate: NextGate;
}

export interface PickerView {
  plan: PickerPlan;
  weekdays: number[];
  setWeekdays: (weekdays: number[]) => void;
  pick: (weekday: number, time: string) => void;
  /** The read failed with nothing to show. */
  failed: boolean;
  warn: string | null;
  error: string | null;
}

/** A time chip's colours: its fill, edge, time and the line under it. */
export interface ChipInk {
  fill: string;
  edge: string;
  ink: string;
  sub: string;
}

/** One time of a day's sheet, as its chip shows and names it. */
export interface ChipView {
  /** The course-zone «HH:MM». */
  time: string;
  /** The time on the viewer's 12 / 24 h clock. */
  label: string;
  /** The line under the time: ✓ picked, or ▲ the weeks it is busy in. */
  sub: string | null;
  /** The spoken name: the time and its status, without the marks. */
  name: string;
  /** Why a disabled chip cannot be picked. */
  hint: string | undefined;
  checked: boolean;
  busy: boolean;
  disabled: boolean;
}

export interface StatusView {
  tone: Tone;
  glyph: Glyph;
  label: string;
}
