import { daySpans } from './day-spans';
import type { DayLayout, DaySpan, TimedItem, WeekBlock } from './week-layout.types';

/** A span with the minutes it is drawn at. */
interface Placed<L> {
  span: DaySpan<L>;
  start: number;
  end: number;
}

/** Overlapping runs: each span joins the run it starts inside, spans come by start. */
function runsOf<L>(spans: readonly Placed<L>[]): Placed<L>[][] {
  const runs: Placed<L>[][] = [];
  let end = -1;
  for (const span of spans) {
    const last = runs.at(-1);
    const joins = last !== undefined && span.start < end;
    end = joins ? Math.max(end, span.end) : span.end;
    if (joins) last.push(span);
    else runs.push([span]);
  }
  return runs;
}

/** The first column free at each span's start (interval partitioning). */
function columnsOf<L>(run: readonly Placed<L>[]): number[] {
  const ends: number[] = [];
  return run.map((span) => {
    const free = ends.findIndex((end) => end <= span.start);
    const column = free === -1 ? ends.length : free;
    ends[column] = span.end;
    return column;
  });
}

const lessonBlock = <L extends TimedItem>(
  placed: Placed<L>,
  column: number,
  columns: number,
): WeekBlock<L> => ({ kind: 'lesson', key: placed.span.item.id, ...placed, column, columns });

/** The minutes from the first start to the last end. */
const hull = (of: readonly { start: number; end: number }[]) => ({
  start: Math.min(...of.map((s) => s.start)),
  end: Math.max(...of.map((s) => s.end)),
});

function groupBlock<L extends TimedItem>(rest: Placed<L>[], column: number): WeekBlock<L> {
  const spans = rest.map((p) => p.span);
  const first = spans[0]?.item.id ?? '';
  return {
    kind: 'group',
    key: `group:${first}`,
    items: spans.map((s) => s.item),
    span: hull(spans),
    ...hull(rest),
    column,
    columns: column + 1,
  };
}

/**
 * A run that needs more than `max` columns keeps `max - 1` of them and puts the rest in one group
 * in the last column, so a 45 pt phone column (`max` 1) shows one block with the count.
 */
function placeRun<L extends TimedItem>(run: Placed<L>[], max: number): WeekBlock<L>[] {
  const columns = columnsOf(run);
  const needed = Math.max(...columns) + 1;
  if (needed <= max) return run.map((span, i) => lessonBlock(span, columns[i] ?? 0, needed));
  const keep = Math.max(max - 1, 0);
  const kept = run.filter((_, i) => (columns[i] ?? 0) < keep);
  const rest = run.filter((_, i) => (columns[i] ?? 0) >= keep);
  const blocks = kept.map((span) => lessonBlock(span, columns[run.indexOf(span)] ?? 0, max));
  return [...blocks, groupBlock(rest, keep)];
}

interface LayoutOptions {
  zone: string;
  maxColumns: number;
  /** The last minute a block may be drawn from, so that its least height still fits. */
  latest?: number;
}

/** One local day's blocks in `zone`: `maxColumns` side by side at most (phone 1, web 2). */
export function layoutDay<L extends TimedItem>(
  items: readonly L[],
  o: LayoutOptions & { date: string },
): DayLayout<L> {
  const latest = o.latest ?? Infinity;
  const spans = daySpans(items, o.date, o.zone).map((span) => ({
    span,
    start: Math.min(span.start, latest),
    end: span.end,
  }));
  const blocks = runsOf(spans).flatMap((run) => placeRun(run, Math.max(o.maxColumns, 1)));
  return { date: o.date, blocks, count: spans.length };
}

/** Every day of a week (or any list of days) laid out alike. */
export function layoutDays<L extends TimedItem>(
  items: readonly L[],
  { dates, ...o }: LayoutOptions & { dates: readonly string[] },
): DayLayout<L>[] {
  return dates.map((date) => layoutDay(items, { ...o, date }));
}
