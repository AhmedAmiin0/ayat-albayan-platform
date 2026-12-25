import { latinDigits } from './plain-text';

// A calendar day is digits and separators too, but only a real one is spared: an 8-digit number
// cut like a date (91-23-4567) is still a phone. Day and month may come in either order (16/12
// or 12/16), the year first or last, and only years 1900-2100 and Hijri years 1400-1500 count. A
// year of two digits counts behind slashes only, as of 2020-2049; isShortDay reads dashes too.

const YEAR_FIRST = /^(?<year>\d{4})(?<sep>[./-])(?<a>\d{1,2})\k<sep>(?<b>\d{1,2})$/u;
const YEAR_LAST = /^(?<a>\d{1,2})(?<sep>[./-])(?<b>\d{1,2})\k<sep>(?<year>\d{4})$/u;
const SHORT_YEAR = /^(?<a>\d{1,2})\/(?<b>\d{1,2})\/[2-4]\d$/u;
const SHORT_DAY = /^(?<a>\d{1,2})(?<sep>[/-])(?<b>\d{1,2})\k<sep>[2-4]\d$/u;
const SHAPES = [YEAR_FIRST, YEAR_LAST, SHORT_YEAR];

/** The day of a file name: «20261216». */
const FILE_DAY = /^(?<year>\d{4})(?<a>\d{2})(?<b>\d{2})$/u;
const TIME = /^(?:[01]\d|2[0-3])[0-5]\d[0-5]\d$/u;

type DayParts = Partial<Record<'year' | 'a' | 'b', string>>;

const within = (value: string | undefined, low: number, high: number): boolean => {
  const n = Number(value);
  return n >= low && n <= high;
};

const knownYear = (year = '2020'): boolean => within(year, 1900, 2100) || within(year, 1400, 1500);

export const isDayAndMonth = (a?: string, b?: string): boolean =>
  (within(a, 1, 31) && within(b, 1, 12)) || (within(a, 1, 12) && within(b, 1, 31));

const plausible = (parts: DayParts | undefined): boolean =>
  parts !== undefined && knownYear(parts.year) && isDayAndMonth(parts.a, parts.b);

export const isCalendarDay = (run: string): boolean => {
  const text = latinDigits(run);
  return SHAPES.some((shape) => plausible(shape.exec(text)?.groups));
};

/** A day whose year has two digits, too few to be sure of it by itself; 14.05.22 is a time. */
export const isShortDay = (run: string): boolean => plausible(SHORT_DAY.exec(run)?.groups);

/** Year, month and day without a sign between them, which only a file name writes. */
export const isFileDay = (run: string): boolean => {
  const parts: DayParts | undefined = FILE_DAY.exec(run)?.groups;
  return plausible(parts) && within(parts?.a, 1, 12);
};

/** Hours, minutes and seconds without a sign between them. */
export const isTime = (digits: string): boolean => TIME.test(digits);
