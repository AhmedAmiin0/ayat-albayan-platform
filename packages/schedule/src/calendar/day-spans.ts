import { addDays, hhmmIn, MINUTE_MS, minutesOfHhmm, wallToUtc } from '@ab/time';
import type { DaySpan } from './week-layout.types';

const DAY_MINUTES = 1440;

interface Bounds {
  from: number;
  to: number;
}

const boundsOf = (date: string, zone: string): Bounds => ({
  from: wallToUtc(date, 0, zone).getTime(),
  to: wallToUtc(addDays(date, 1), 0, zone).getTime(),
});

const wallMinute = (at: number, zone: string): number => minutesOfHhmm(hhmmIn(at, zone));

/**
 * The later of the wall end and the elapsed end: on the night the clocks go back the wall end
 * can read earlier than the start, on the night they go forward the elapsed end is an hour short.
 */
function endMinute(o: { s: number; e: number; start: number }, day: Bounds, zone: string): number {
  if (o.e >= day.to) return DAY_MINUTES;
  const elapsed = o.start + (o.e - Math.max(o.s, day.from)) / MINUTE_MS;
  return Math.min(Math.max(wallMinute(o.e, zone), elapsed), DAY_MINUTES);
}

function spanOn<L extends { starts_at: string; ends_at: string }>(
  item: L,
  day: Bounds,
  zone: string,
): DaySpan<L> | null {
  const s = Date.parse(item.starts_at);
  const e = Math.max(Date.parse(item.ends_at), s + MINUTE_MS);
  if (e <= day.from || s >= day.to) return null;
  const before = s < day.from;
  const start = before ? 0 : wallMinute(s, zone);
  return { item, start, end: endMinute({ s, e, start }, day, zone), before, after: e > day.to };
}

/**
 * Each item's part on the local day `date` in `zone`, by start then longest first. A lesson
 * across midnight has a part on both days.
 */
export function daySpans<L extends { starts_at: string; ends_at: string }>(
  items: readonly L[],
  date: string,
  zone: string,
): DaySpan<L>[] {
  const day = boundsOf(date, zone);
  return items
    .flatMap((item) => spanOn(item, day, zone) ?? [])
    .sort((a, b) => a.start - b.start || b.end - a.end);
}
