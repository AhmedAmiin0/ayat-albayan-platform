import { hhmmIn, localDateIn, minutesOfHhmm } from '@ab/time';
import type { HourRange } from './week-layout.types';

interface Minutes {
  start: number;
  end: number;
}

/** The academy teaches from the morning to midnight: the axis of an empty week. */
export const DEFAULT_HOURS: HourRange = { from: 9, to: 24 };
/** A short day still reads as a day. */
const MIN_HOURS = 4;

/** «Always available» windows cover the whole day and would bring back midnight to midnight. */
const isPartDay = (w: Minutes): boolean => w.end - w.start < 1440;

function widen({ from, to }: HourRange): HourRange {
  const short = Math.max(MIN_HOURS - (to - from), 0);
  const end = Math.min(to + short, 24);
  return { from: Math.max(Math.min(from, end - MIN_HOURS), 0), to: end };
}

/**
 * The hours the week grid draws: around the lessons and the working windows (both in wall
 * minutes of their day), never the whole day for «always available», at least four hours.
 */
export function hourRange(
  input: { spans: readonly Minutes[]; windows?: readonly Minutes[] },
  fallback: HourRange = DEFAULT_HOURS,
): HourRange {
  const all = [...input.spans, ...(input.windows ?? []).filter(isPartDay)];
  if (all.length === 0) return fallback;
  const from = Math.floor(Math.min(...all.map((m) => m.start)) / 60);
  const to = Math.ceil(Math.max(...all.map((m) => m.end)) / 60);
  return widen({ from, to });
}

/** Where «now» falls: its local day and wall minute, or null when the days do not hold it. */
export function nowMark(
  now: Date,
  o: { dates: readonly string[]; zone: string },
): { date: string; minute: number } | null {
  const date = localDateIn(now, o.zone);
  return o.dates.includes(date) ? { date, minute: minutesOfHhmm(hhmmIn(now, o.zone)) } : null;
}

const inRange = (minute: number, range: HourRange): boolean =>
  minute >= range.from * 60 && minute < range.to * 60;

/**
 * The first wall minute to scroll to: an hour before «now» when it is on screen, else the first
 * lesson, else the top of the axis.
 */
export function firstScrollMinute(o: {
  range: HourRange;
  now: { minute: number } | null;
  starts: readonly number[];
}): number {
  const top = o.range.from * 60;
  const now = o.now && inRange(o.now.minute, o.range) ? o.now.minute : null;
  if (now !== null) return Math.max(top, now - 60);
  return o.starts.length > 0 ? Math.max(top, Math.min(...o.starts)) : top;
}
