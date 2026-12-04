// Sheet wall-clock values → UTC (rule 6). read-excel-file returns serial dates as Date objects
// whose UTC parts are the sheet's wall clock; extraction keeps them zone-less and mappers add the
// tz here.
import { localDateIn, wallInstant } from '@ab/time';

/**
 * Date cell → 'YYYY-MM-DD' (midnight), 'HH:mm' (time-only, Excel day 0) or 'YYYY-MM-DDTHH:mm:ss'.
 */
export function wallClock(d: Date): string {
  const iso = d.toISOString();
  if (iso.startsWith('1899-12-30') || iso.startsWith('1899-12-31')) return iso.slice(11, 16);
  if (iso.slice(11, 19) === '00:00:00') return iso.slice(0, 10);
  return iso.slice(0, 19);
}

/**
 * The UTC instant of wall clock `date` `time` ('HH:mm') in `tz`; DST-safe (second pass). Same as
 * web zonedToUtc.
 */
export function zonedToUtc(o: { date: string; time: string; tz: string }): Date {
  return wallInstant(o.date, o.time, o.tz);
}

/** Inclusive local-day window check on 'YYYY-MM-DD' strings (A6: reports 2026-08-01..today). */
export function inWindow(o: { date: string; from: string; to: string }): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(o.date) && o.date >= o.from && o.date <= o.to;
}

/** Today's local date in `tz`. */
export function localToday(o: { now: Date; tz: string }): string {
  return localDateIn(o.now, o.tz);
}

/** 'YYYY-MM-DD' part of a zone-less sheet date, or null. */
export function sheetDay(raw: string | null): string | null {
  const d = raw?.slice(0, 10);
  return d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}
