import {
  daySpans,
  firstScrollMinute,
  hourRange,
  layoutDays,
  nowMark,
  type HourRange,
  type TimedItem,
} from '@ab/schedule';
import type { WeekGridView } from './schedule-views.types';

export interface WeekGridInput<L extends TimedItem> {
  lessons: readonly L[];
  dates: readonly string[];
  zone: string;
  /** Side by side at most: 1 on a phone column, 3 on the web. */
  maxColumns: number;
  now: Date;
  /** Working windows (instants) that widen the hours; «always available» ones are ignored. */
  windows?: readonly { starts_at: string; ends_at: string }[];
  fallback?: HourRange;
}

const minutesOn = (
  items: readonly { starts_at: string; ends_at: string }[],
  o: { dates: readonly string[]; zone: string },
) => o.dates.flatMap((date) => daySpans(items, date, o.zone));

/** Everything a week grid draws, computed once for both apps. */
export function weekGrid<L extends TimedItem>(input: WeekGridInput<L>): WeekGridView<L> {
  const { dates, zone } = input;
  const days = layoutDays(input.lessons, { dates, zone, maxColumns: input.maxColumns });
  const spans = days.flatMap((d) => d.blocks);
  const windows = minutesOn(input.windows ?? [], { dates, zone });
  const hours = hourRange({ spans, windows }, input.fallback);
  const now = nowMark(input.now, { dates, zone });
  const starts = spans.map((b) => b.start);
  return { days, hours, now, scrollTo: firstScrollMinute({ range: hours, now, starts }) };
}
