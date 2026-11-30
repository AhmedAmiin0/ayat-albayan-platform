import { localDateIn } from '@ab/time';

/** The local calendar day in `tz` as YYYY-MM-DD, for GET /lessons/day?date (a key, not display). */
export function localDate(now: Date, tz: string): string {
  return localDateIn(now, tz);
}
