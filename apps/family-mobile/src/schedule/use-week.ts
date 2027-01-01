import { scheduleWeek, weekSchedule } from '@ab/client-core';
import type { PortalStudent } from '@ab/shared';
import { calendarDayText, type ClockOptions } from '@ab/time';
import { useState } from 'react';
import { locale, useNow } from '@ab/mobile-kit';
import { ownPage, useChildrenLessons, useFamilyClock, useFamilyPick, usePortalMe } from '@/portal';

/** The join button lights up within a few seconds of the window. */
const TICK_MS = 5000;
const NONE: readonly PortalStudent[] = [];

interface Reads {
  failed: boolean;
  retry: () => void;
}

/** With /portal/me failed and nothing cached the pick stays loading: a failure to retry too. */
function failureOf(me: ReturnType<typeof usePortalMe>, reads: Reads): Reads {
  const meFailed = me.isError && me.data === undefined;
  return {
    failed: reads.failed || meFailed,
    retry: () => {
      void me.refetch();
      reads.retry();
    },
  };
}

/**
 * The student's zone for the days as for the rows' times (ScheduleRow): a lesson after the
 * student's midnight sits under the student's day, whatever zone this phone is in.
 */
function weekClock(viewer: ClockOptions, students: readonly PortalStudent[]): ClockOptions {
  return { ...viewer, tz: students[0]?.tz ?? viewer.tz };
}

/** The week of the student in view, on that student's clock. */
export function useWeek() {
  const me = usePortalMe();
  const kind = me.data?.kind;
  const pick = useFamilyPick();
  const students = pick.state === 'one' ? [pick.student] : NONE;
  const [offset, setOffset] = useState(0);
  const reads = useChildrenLessons(students);
  const clock = weekClock(useFamilyClock(), students);
  const now = useNow(TICK_MS);
  const bounds = scheduleWeek(now, clock.tz, offset);
  const day = (d: string): string => calendarDayText(d, locale, { day: 'numeric', month: 'long' });
  return {
    /** Also treated as the viewer's own week while /portal/me loads. */
    own: ownPage(kind, students[0] ?? null),
    offset,
    setOffset,
    range: `${day(bounds.from)} – ${day(bounds.to)}`,
    days: weekSchedule({ children: reads.children, tz: clock.tz, offset }, now),
    loading: reads.loading || pick.state === 'loading',
    ...failureOf(me, reads),
    clock,
    now,
  };
}

export type Week = ReturnType<typeof useWeek>;
