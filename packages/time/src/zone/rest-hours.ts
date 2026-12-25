import { addCalendarDays } from './calendar';
import { hhmmIn, localDateIn, wallInstant } from './zoned';

const REST_FROM = '23:00';
const REST_UNTIL = '08:00';

/** The instant rest ends when `now` is inside 23:00–08:00 in `zone`; null outside it. */
export function restEndsAt(now: Date, zone: string): Date | null {
  const clock = hhmmIn(now, zone);
  const today = localDateIn(now, zone);
  if (clock >= REST_UNTIL && clock < REST_FROM) return null;
  const day = clock >= REST_FROM ? addCalendarDays(today, 1) : today;
  return wallInstant(day, REST_UNTIL, zone);
}

/** The next 23:00 in `zone`, strictly after `now`. */
export function nextRestStart(now: Date, zone: string): Date {
  const today = wallInstant(localDateIn(now, zone), REST_FROM, zone);
  if (today.getTime() > now.getTime()) return today;
  return wallInstant(addCalendarDays(localDateIn(now, zone), 1), REST_FROM, zone);
}
