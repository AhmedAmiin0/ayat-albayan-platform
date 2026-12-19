import { clockOfHhmm } from '@ab/time';
import { tzCity, t, type Clock } from '@ab/web-kit';

const weekday: Record<string, string> = t.enums.weekday;

const inCity = (time: string, tz: string): string =>
  t.schedule.inCity.replace('{time}', time).replace('{city}', tzCity(tz) ?? tz);

/** A weekday at its time, with the family's city when its zone is not the viewer's (`clock.tz`). */
export function dayAtText(
  p: { weekday: number; time: string },
  clock: Clock & { tz: string },
  tz: string,
): string {
  const at = clockOfHhmm(p.time, clock.cycle, clock.locale);
  const time = tz === clock.tz ? at : inCity(at, tz);
  return t.booking.dayAt.replace('{day}', weekday[String(p.weekday)] ?? '').replace('{time}', time);
}
