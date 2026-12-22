import { asciiDigits } from '@ab/core';

const DAY_FIRST = /^(\d{1,2})([/-])(\d{1,2})\2(\d{4})$/;
const ISO = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

const isLeap = (year: number): boolean => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

/** 0 for a month that does not exist, so no day fits it. */
const daysIn = (year: number, month: number): number =>
  (MONTH_DAYS[month - 1] ?? 0) + (month === 2 && isLeap(year) ? 1 : 0);

const pad = (n: number): string => String(n).padStart(2, '0');

/** A calendar day as YYYY-MM-DD, or null; d/m/yyyy and dd-mm-yyyy are read day first. */
export function parseDay(raw: string): string | null {
  const parts = ISO.exec(asciiDigits(raw).trim().replace(DAY_FIRST, '$4-$3-$1'));
  if (parts === null) return null;
  const [year, month, day] = [Number(parts[1]), Number(parts[2]), Number(parts[3])];
  return day >= 1 && day <= daysIn(year, month)
    ? `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`
    : null;
}
