import { daySpans } from './day-spans';
import type { DayLayout, DaySpan, TimedItem, WeekBlock } from './week-layout.types';

/** Overlapping runs: each span joins the run it starts inside, spans come by start. */
function runsOf<L>(spans: readonly DaySpan<L>[]): DaySpan<L>[][] {
  const runs: DaySpan<L>[][] = [];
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
function columnsOf<L>(run: readonly DaySpan<L>[]): number[] {
  const ends: number[] = [];
  return run.map((span) => {
    const free = ends.findIndex((end) => end <= span.start);
    const column = free === -1 ? ends.length : free;
    ends[column] = span.end;
    return column;
  });
}

const lessonBlock = <L extends TimedItem>(
  span: DaySpan<L>,
  column: number,
  columns: number,
): WeekBlock<L> => ({
  kind: 'lesson',
  key: span.item.id,
  span,
  start: span.start,
  end: span.end,
  column,
  columns,
});

function groupBlock<L extends TimedItem>(spans: DaySpan<L>[], column: number): WeekBlock<L> {
  const first = spans[0]?.item.id ?? '';
  return {
    kind: 'group',
    key: `group:${first}`,
    items: spans.map((s) => s.item),
    start: Math.min(...spans.map((s) => s.start)),
    end: Math.max(...spans.map((s) => s.end)),
    column,
    columns: column + 1,
  };
}

/**
 * A run that needs more than `max` columns keeps `max - 1` of them and puts the rest in one group
 * in the last column, so a 45 pt phone column (`max` 1) shows one block with the count.
 */
function placeRun<L extends TimedItem>(run: DaySpan<L>[], max: number): WeekBlock<L>[] {
  const columns = columnsOf(run);
  const needed = Math.max(...columns) + 1;
  if (needed <= max) return run.map((span, i) => lessonBlock(span, columns[i] ?? 0, needed));
  const keep = Math.max(max - 1, 0);
  const kept = run.filter((_, i) => (columns[i] ?? 0) < keep);
  const rest = run.filter((_, i) => (columns[i] ?? 0) >= keep);
  const blocks = kept.map((span) => lessonBlock(span, columns[run.indexOf(span)] ?? 0, max));
  return [...blocks, groupBlock(rest, keep)];
}

/** One local day's blocks in `zone`: `maxColumns` side by side at most (phone 1, web 3). */
export function layoutDay<L extends TimedItem>(
  items: readonly L[],
  o: { date: string; zone: string; maxColumns: number },
): DayLayout<L> {
  const spans = daySpans(items, o.date, o.zone);
  const blocks = runsOf(spans).flatMap((run) => placeRun(run, Math.max(o.maxColumns, 1)));
  return { date: o.date, blocks, count: spans.length };
}

/** Every day of a week (or any list of days) laid out alike. */
export function layoutDays<L extends TimedItem>(
  items: readonly L[],
  o: { dates: readonly string[]; zone: string; maxColumns: number },
): DayLayout<L>[] {
  return o.dates.map((date) => layoutDay(items, { date, zone: o.zone, maxColumns: o.maxColumns }));
}
