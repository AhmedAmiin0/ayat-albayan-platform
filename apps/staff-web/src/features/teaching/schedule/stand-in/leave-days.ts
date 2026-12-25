import { counted } from '@ab/core';
import type { LeaveWithLessons } from '@ab/shared';
import { calendarDaysBetween } from '@ab/time';
import { t, viewerZone, type Clock } from '@ab/web-kit';
import { formatTimeOff, timeOffDraftOf } from '@/features/people/teachers';

type LeaveDays = Pick<LeaveWithLessons, 'starts_at' | 'ends_at'> & {
  tz?: LeaveWithLessons['teacher']['tz'];
};

/** The days of a leave as they are for its teacher, counted when there are several. */
export function leaveDaysText({ starts_at, ends_at, tz }: LeaveDays, clock: Clock): string {
  const text = formatTimeOff(starts_at, ends_at, { ...clock, tz });
  const { from, to } = timeOffDraftOf({ starts_at, ends_at, reason: null }, tz ?? viewerZone());
  const days = calendarDaysBetween(from, to) + 1;
  return days > 1 ? `${text} · ${counted(t.hr.standIn.web.days, days)}` : text;
}
