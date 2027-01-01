import { currentServerNow } from '@ab/client-core';
import { addCalendarMonths, RIYADH_TZ } from '@ab/time';
import { localDate } from '@/today/lib/timeline';

/** This month in Riyadh, `YYYY-MM` (the academy's reporting clock, as the web's currentMonth). */
// academy day (docs/34 b): the finance month is the academy's.
export const currentMonth = (now: Date = currentServerNow()): string =>
  localDate(now, RIYADH_TZ).slice(0, 7);

/** `2026-12` + 1 → `2027-01`. */
export function shiftMonth(month: string, delta: number): string {
  return addCalendarMonths(month, delta).slice(0, 7);
}

/** The month that ended: what is paid now, as a payout waits for its month to be over. */
export const lastMonth = (now: Date = currentServerNow()): string =>
  shiftMonth(currentMonth(now), -1);

/** Months after the newest one hold nothing yet: the picker stops there. */
export const canGoNext = (month: string, latest: string = currentMonth()): boolean =>
  month < latest;

/** The four years the summary offers, newest first (the web's list). */
export function summaryYears(now: Date = currentServerNow()): string[] {
  const year = Number(currentMonth(now).slice(0, 4));
  return Array.from({ length: 4 }, (_, i) => String(year - i));
}

/** A year's dashboard range in Riyadh days; the current year ends today. */
export function yearRange(
  year: string,
  now: Date = currentServerNow(),
): { from: string; to: string } {
  const today = localDate(now, RIYADH_TZ);
  return { from: `${year}-01-01`, to: today.startsWith(year) ? today : `${year}-12-31` };
}
