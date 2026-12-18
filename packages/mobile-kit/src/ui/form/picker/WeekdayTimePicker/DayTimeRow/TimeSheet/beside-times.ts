import { otherZoneClock, zonedInstant } from '@ab/time';
import { t } from '../../../../../../lib/i18n/i18n';
import { locale } from '../../../../../../lib/i18n/locale';
import type { DayRow, RowContext } from '../../WeekdayTimePicker.types';

/** The picked time on the viewer's and on the teacher's own clocks, each only when it differs. */
export function besideTimes(row: DayRow, ctx: RowContext): string[] {
  const { time } = row.pick;
  const date = row.firstDate;
  if (time === null || date === null) return [];
  const at = new Date(zonedInstant(date, time, ctx.tz));
  const opts = { tz: ctx.tz, cycle: ctx.viewer.cycle, locale };
  const mine = otherZoneClock(at, ctx.viewer.tz, opts);
  const teacher = otherZoneClock(at, ctx.teacherTz, opts);
  return [
    mine === null ? null : t.lessonTimes.viewerTime.replace('{time}', mine),
    teacher === null ? null : t.lessonTimes.teacherTime.replace('{time}', teacher),
  ].filter((line) => line !== null);
}
