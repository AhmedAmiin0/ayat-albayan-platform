import { lessonWhenAt } from '@ab/shared';
import type { Conflict } from '@ab/schedule';
import { clockOf, sameClockAt } from '@ab/time';
import { tzCity, t, type Clock } from '@ab/web-kit';

/** Clashes with the teacher's own week, read better on the teacher's clock (a DST shift shows). */
const TEACHER_SIDE = new Set<Conflict['kind']>(['outside_availability', 'time_off']);

/** The viewer's wall clock, plus the teacher's own when it differs; `clock.tz` is the viewer's. */
export function conflictText(
  c: Conflict,
  clock: Clock & { tz: string },
  teacherTz?: string,
): string {
  const at = new Date(c.startsAt);
  const tz = clock.tz;
  let when = lessonWhenAt(at, clock);
  if (teacherTz && !sameClockAt(at, { a: teacherTz, b: tz }) && TEACHER_SIDE.has(c.kind)) {
    const city = tzCity(teacherTz) ?? teacherTz;
    when += `${t.common.listSeparator}${t.booking.teacherClock.replace('{time}', clockOf(at, { ...clock, tz: teacherTz })).replace('{city}', city)}`;
  }
  return t.booking.conflict[c.kind].replace('{when}', when);
}

export const SHOWN_CONFLICTS = 5;

/** «Name: » before a student's clash, when the caller knows the student's name. */
export const namePrefix = (
  names: Readonly<Record<string, string>>,
  id: string | undefined,
): string => {
  const name = id === undefined ? undefined : names[id];
  return name ? `${name}: ` : '';
};
