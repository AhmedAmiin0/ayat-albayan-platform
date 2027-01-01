/** A lesson as the calendar views need it: half-open [starts_at, ends_at), ISO instants. */
export interface TimedItem {
  id: string;
  starts_at: string;
  ends_at: string;
}

/** One item's part on one local day, in wall minutes from that day's midnight (0 to 1440). */
export interface DaySpan<L> {
  item: L;
  start: number;
  end: number;
  /** It began on an earlier day or goes on into the next. */
  before: boolean;
  after: boolean;
}

/** A single lesson in its column of the day. */
export interface LessonBlock<L> {
  kind: 'lesson';
  key: string;
  span: DaySpan<L>;
  start: number;
  end: number;
  column: number;
  columns: number;
}

/** Lessons that do not fit side by side: one block with their count, opened as a list. */
export interface GroupBlock<L> {
  kind: 'group';
  key: string;
  items: L[];
  /** The real minutes, to name the group by; a grid may draw `start` and `end` elsewhere. */
  span: Pick<DaySpan<L>, 'start' | 'end'>;
  start: number;
  end: number;
  column: number;
  columns: number;
}

export type WeekBlock<L> = LessonBlock<L> | GroupBlock<L>;

export interface DayLayout<L> {
  date: string;
  blocks: WeekBlock<L>[];
  /** Every item on the day, the grouped ones included. */
  count: number;
}

/** Whole hours of the axis, `[from, to)`; 0 to 24. */
export interface HourRange {
  from: number;
  to: number;
}

/** A day's lessons for a month cell: the first lines, then how many more. */
export interface DayLines<L> {
  lines: L[];
  more: number;
  total: number;
}
