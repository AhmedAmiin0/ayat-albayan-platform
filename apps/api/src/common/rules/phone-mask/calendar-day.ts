import { latinDigits } from './plain-text';

// A calendar day is digits and separators too, but only a real one is spared: an 8-digit number
// cut like a date (91-23-4567) is still a phone. Day and month may come in either order (16/12
// or 12/16), the year first or last, and only years 1900-2100 and Hijri years 1400-1500 count.

const YEAR_FIRST = /^(?<year>\d{4})(?<sep>[./-])(?<a>\d{1,2})\k<sep>(?<b>\d{1,2})$/u;
const YEAR_LAST = /^(?<a>\d{1,2})(?<sep>[./-])(?<b>\d{1,2})\k<sep>(?<year>\d{4})$/u;
const SHAPES = [YEAR_FIRST, YEAR_LAST];

const DAY = String.raw`\d{1,4}[./-]\d{1,2}[./-]\d{1,4}`;
const TWO_DAYS = new RegExp(String.raw`^(?<from>${DAY})\s*-\s*(?<to>${DAY})$`, 'u');

type DayParts = Partial<Record<'year' | 'a' | 'b', string>>;

const within = (value: string | undefined, low: number, high: number): boolean => {
  const n = Number(value);
  return n >= low && n <= high;
};

const knownYear = ({ year }: DayParts): boolean =>
  within(year, 1900, 2100) || within(year, 1400, 1500);

const dayAndMonth = ({ a, b }: DayParts): boolean =>
  (within(a, 1, 31) && within(b, 1, 12)) || (within(a, 1, 12) && within(b, 1, 31));

const plausible = (parts: DayParts | undefined): boolean =>
  parts !== undefined && knownYear(parts) && dayAndMonth(parts);

export const isCalendarDay = (run: string): boolean => {
  const text = latinDigits(run);
  return SHAPES.some((shape) => plausible(shape.exec(text)?.groups));
};

/** «2026-12-16 - 2026-12-20»: a dash between two real days. */
export const isDayRange = (run: string): boolean => {
  const { from = '', to = '' } = TWO_DAYS.exec(latinDigits(run))?.groups ?? {};
  return isCalendarDay(from) && isCalendarDay(to);
};
