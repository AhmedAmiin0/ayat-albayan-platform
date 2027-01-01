import {
  daySpans,
  firstScrollMinute,
  hourRange,
  layoutDays,
  nowMark,
  type DayLayout,
  type HourRange,
  type TimedItem,
  type WeekBlock,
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

/** «Always available» windows (whole days, merged across midnight) say nothing about the hours. */
const PART_DAY_MS = 20 * 3_600_000;
/** A block pinned to the edge of the axis keeps a visible, tappable height. */
const MIN_BLOCK_MINUTES = 15;
/**
 * What a block needs before the end of the axis: a web block is at least 44 px high and an hour is
 * 88 px. A phone block needs only its quarter hour; half an hour also gives it one whole line.
 */
const EDGE_MINUTES = 30;

const minutesOn = (
  items: readonly { starts_at: string; ends_at: string }[],
  o: { dates: readonly string[]; zone: string },
) => o.dates.flatMap((date) => daySpans(items, date, o.zone));

const isPartDay = (w: { starts_at: string; ends_at: string }): boolean =>
  Date.parse(w.ends_at) - Date.parse(w.starts_at) < PART_DAY_MS;

/** Blocks outside the hours shown (an early tail of last night's lesson) sit at the axis edge. */
function clampTo<L>(days: DayLayout<L>[], hours: HourRange): DayLayout<L>[] {
  const top = hours.from * 60;
  const bottom = hours.to * 60;
  const clamp = (b: WeekBlock<L>): WeekBlock<L> => {
    const start = Math.max(b.start, top);
    return { ...b, start, end: Math.min(Math.max(b.end, start + MIN_BLOCK_MINUTES), bottom) };
  };
  return days.map((d) => ({ ...d, blocks: d.blocks.map(clamp) }));
}

const onAxis = (now: { minute: number } | null, hours: HourRange): boolean =>
  now !== null && now.minute >= hours.from * 60 && now.minute < hours.to * 60;

/**
 * Everything a week grid draws, computed once for both apps. The hours follow the lessons that
 * start on each day (not the after-midnight tail of the evening before) and the part-day working
 * windows; «now» is shown only when it falls on the axis.
 */
export function weekGrid<L extends TimedItem>(input: WeekGridInput<L>): WeekGridView<L> {
  const { dates, zone } = input;
  const spans = minutesOn(input.lessons, { dates, zone }).filter((s) => !s.before);
  const windows = minutesOn((input.windows ?? []).filter(isPartDay), { dates, zone });
  const hours = hourRange({ spans, windows }, input.fallback);
  const latest = hours.to * 60 - EDGE_MINUTES;
  const { maxColumns } = input;
  const laid = layoutDays(input.lessons, { dates, zone, maxColumns, latest });
  const mark = nowMark(input.now, { dates, zone });
  const now = onAxis(mark, hours) ? mark : null;
  const starts = spans.map((s) => s.start);
  const days = clampTo(laid, hours);
  return { days, hours, now, scrollTo: firstScrollMinute({ range: hours, now, starts }) };
}
