import { asciiDigits } from '@ab/core';
import { addCalendarDays, localDateIn } from '@ab/time';
import type { CellValue } from '@/modules/platform/google-sync/google-client.port';

// Serial dates count from 1899-12-30; text dates are parsed; all become yyyy-mm-dd or null.

/** Day 0 of a Sheets serial date. */
const EPOCH = '1899-12-30';
const pad = (n: number): string => String(n).padStart(2, '0');
const within = (n: number, low: number, high: number): boolean => n >= low && n <= high;
const ymd = (y: number, m: number, d: number): string | null =>
  within(m, 1, 12) && within(d, 1, 31) && within(y, 2000, 2100) ? `${y}-${pad(m)}-${pad(d)}` : null;
const isSerialDay = (n: number): boolean => n > 30_000 && n < 80_000;

/** Text date patterns in the order they are tried: the first that matches decides. */
const TEXT_DATES: readonly (readonly [RegExp, (m: RegExpExecArray) => string | null])[] = [
  [/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/, (m) => ymd(Number(m[1]), Number(m[2]), Number(m[3]))],
  [/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/, (m) => ymd(Number(m[3]), Number(m[2]), Number(m[1]))],
];

function textDate(text: string): string | null {
  // Arabic-Indic and Persian digits become ASCII so localized dates parse.
  const s = asciiDigits(text.trim());
  for (const [pattern, toYmd] of TEXT_DATES) {
    const match = pattern.exec(s);
    if (match) return toYmd(match);
  }
  return null;
}

export function sheetDate(cell: CellValue): string | null {
  if (typeof cell === 'number') {
    return isSerialDay(cell) ? addCalendarDays(EPOCH, Math.floor(cell)) : null;
  }
  return typeof cell === 'string' ? textDate(cell) : null;
}

/** The date in a time zone, yyyy-mm-dd (the report's lesson day in Riyadh). */
export function localDate(at: string, tz: string): string {
  return localDateIn(new Date(at), tz);
}
