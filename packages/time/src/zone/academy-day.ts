import { addCalendarDays } from './calendar';
import { localDateIn, wallInstant } from './zoned';

/** A lesson that ends after midnight still belongs to the evening it began in. */
const TURNS_AT = '03:00';

interface AcademyDay {
  day: string;
  start: Date;
}

const turnOf = (day: string, zone: string): AcademyDay => ({
  day,
  start: wallInstant(day, TURNS_AT, zone),
});

/**
 * Compared with the instant of 03:00, not «now minus 3 hours»: on the night of a clock change
 * that is up to an hour off. Of two 03:00s the later one counts (wallToUtc), so no day returns.
 */
function academyDayAt(now: Date | number, zone: string): AcademyDay {
  const today = turnOf(localDateIn(now, zone), zone);
  const begun = today.start.getTime() <= new Date(now).getTime();
  return begun ? today : turnOf(addCalendarDays(today.day, -1), zone);
}

/** «YYYY-MM-DD»: the academy's day at `now` in `zone`; it turns at 03:00, not at midnight. */
export const academyDay = (now: Date | number, zone: string): string => academyDayAt(now, zone).day;

/** The instant the academy's day at `now` began. */
export const academyDayStart = (now: Date | number, zone: string): Date =>
  academyDayAt(now, zone).start;
