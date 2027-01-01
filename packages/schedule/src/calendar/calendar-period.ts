import { addDays, shiftCalendarMonths, wallToUtc, weekDates, weekStart } from '@ab/time';
import type { SchedulePeriod } from './calendar-period.schemas';

const firstOfMonth = (date: string): string => `${date.slice(0, 7)}-01`;
const lastOfMonth = (date: string): string =>
  addDays(shiftCalendarMonths(firstOfMonth(date), 1), -1);

/** A month is drawn in whole Saturday-to-Friday weeks: 4 to 6 weeks, at most 42 days. */
const SPANS: Record<SchedulePeriod, (date: string) => { first: string; end: string }> = {
  day: (date) => ({ first: date, end: addDays(date, 1) }),
  week: (date) => ({ first: weekStart(date), end: addDays(weekStart(date), 7) }),
  month: (date) => ({
    first: weekStart(firstOfMonth(date)),
    end: addDays(weekStart(lastOfMonth(date)), 7),
  }),
};

/** The local days `[first, end)` the period around `date` draws. */
export const periodSpan = (period: SchedulePeriod, date: string): { first: string; end: string } =>
  SPANS[period](date);

/** Every local day the period draws, in order. */
export function periodDays(period: SchedulePeriod, date: string): string[] {
  const { first, end } = periodSpan(period, date);
  const weeks = Math.ceil((Date.parse(end) - Date.parse(first)) / (7 * 86_400_000));
  const days = Array.from({ length: weeks }, (_, i) => weekDates(addDays(first, 7 * i))).flat();
  return period === 'day' ? [date] : days;
}

const STEPS: Record<SchedulePeriod, (date: string, by: number) => string> = {
  day: (date, by) => addDays(date, by),
  week: (date, by) => addDays(date, 7 * by),
  month: (date, by) => shiftCalendarMonths(date, by),
};

/** The same place one period later (negative: earlier); a month keeps the day, clamped. */
export const stepPeriod = (period: SchedulePeriod, date: string, by: number): string =>
  STEPS[period](date, by);

const KEYS: Record<SchedulePeriod, (date: string) => string> = {
  day: (date) => date,
  week: (date) => weekStart(date),
  month: (date) => date.slice(0, 7),
};

/** The period around `date` holds `today`. */
export const isCurrentPeriod = (period: SchedulePeriod, date: string, today: string): boolean =>
  KEYS[period](date) === KEYS[period](today);

/** `[from, to)` instants (ISO) of the period's days in `zone`; DST days are 23 or 25 h. */
export function periodWindow(
  period: SchedulePeriod,
  date: string,
  zone: string,
): { from: string; to: string } {
  const { first, end } = periodSpan(period, date);
  const iso = (date: string) => wallToUtc(date, 0, zone).toISOString();
  return { from: iso(first), to: iso(end) };
}
