// A calendar day is digits and separators too, but only a real one is spared: an 8-digit number
// cut like a date (91-23-4567) is still a phone. Day and month may come in either order (16/12
// or 12/16), the year first or last, and only years 1900-2100 count.

const YEAR_FIRST = /^(?<year>\d{4})(?<sep>[./-])(?<a>\d{1,2})\k<sep>(?<b>\d{1,2})$/u;
const YEAR_LAST = /^(?<a>\d{1,2})(?<sep>[./-])(?<b>\d{1,2})\k<sep>(?<year>\d{4})$/u;
const SHAPES = [YEAR_FIRST, YEAR_LAST];

/** Arabic-Indic (U+0660) and Persian (U+06F0) zeros sit on a multiple of 16. */
const EASTERN_DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/gu;
const latinDigits = (text: string): string =>
  text.replace(EASTERN_DIGIT, (d) => String((d.codePointAt(0) ?? 0) % 16));

type DayParts = Partial<Record<'year' | 'a' | 'b', string>>;

const within = (value: string | undefined, low: number, high: number): boolean => {
  const n = Number(value);
  return n >= low && n <= high;
};

const dayAndMonth = ({ a, b }: DayParts): boolean =>
  (within(a, 1, 31) && within(b, 1, 12)) || (within(a, 1, 12) && within(b, 1, 31));

const plausible = (parts: DayParts | undefined): boolean =>
  parts !== undefined && within(parts.year, 1900, 2100) && dayAndMonth(parts);

export const isCalendarDay = (run: string): boolean => {
  const text = latinDigits(run);
  return SHAPES.some((shape) => plausible(shape.exec(text)?.groups));
};
