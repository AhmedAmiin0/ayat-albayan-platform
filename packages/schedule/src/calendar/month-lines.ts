import type { DayLines } from './week-layout.types';

/**
 * A month cell's lines by start: all of them when they fit in `rows`, else `rows - 1` and a
 * «+n» row for the rest.
 */
export function dayLines<L extends { starts_at: string }>(
  items: readonly L[],
  rows: number,
): DayLines<L> {
  const sorted = [...items].sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const keep = sorted.length <= rows ? sorted.length : Math.max(rows - 1, 0);
  return { lines: sorted.slice(0, keep), more: sorted.length - keep, total: sorted.length };
}

/** The rows a cell of `height` holds under its date head, kept between `min` and `max`. */
export function rowsThatFit(o: {
  height: number;
  head: number;
  row: number;
  min: number;
  max: number;
}): number {
  const fit = Math.floor((o.height - o.head) / Math.max(o.row, 1));
  return Math.min(Math.max(fit, o.min), o.max);
}
