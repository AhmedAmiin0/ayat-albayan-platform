import { counted } from '@ab/core';
import type { LeaveWithLessons } from '@ab/shared';
import { calendarDaysBetween } from '@ab/time';
import { t, type Clock } from '@ab/web-kit';
import { formatTimeOff, timeOffDraftOf, wholeDaysZone } from '@/features/people/teachers';

type LeaveDays = Pick<LeaveWithLessons, 'starts_at' | 'ends_at'> & {
  tz?: LeaveWithLessons['teacher']['tz'];
};

const daysIn = ({ starts_at, ends_at }: LeaveDays, zone: string): number => {
  const { from, to } = timeOffDraftOf({ starts_at, ends_at, reason: null }, zone);
  return calendarDaysBetween(from, to) + 1;
};

/** A leave as its days, counted when there are several, or as the hours of the reader. */
export function leaveDaysText(leave: LeaveDays, clock: Clock & { tz: string }): string {
  const zones = { tz: leave.tz, readerTz: clock.tz };
  const text = formatTimeOff(leave.starts_at, leave.ends_at, { ...clock, ...zones });
  const zone = wholeDaysZone(leave, zones);
  const days = zone === null ? 1 : daysIn(leave, zone);
  return days > 1 ? `${text} · ${counted(t.hr.standIn.web.days, days)}` : text;
}
