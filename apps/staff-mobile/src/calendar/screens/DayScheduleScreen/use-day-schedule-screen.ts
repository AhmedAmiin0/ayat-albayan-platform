import { useScheduleView } from '@ab/client-core';
import type { LessonView, ScheduleOverview } from '@ab/schedule';
import { useState } from 'react';
import { useNow, useTabBarInset } from '@ab/mobile-kit';
import { useLessonAction } from '@/today';
import { headerLine } from '@/calendar/agenda/agenda';
import { useLessonDetails } from '@/calendar/details/use-lesson-details';
import { dayCounts, teacherAgendas, type TeacherFilter } from '@/calendar/overview/overview';
import { viewerToday, weekStart } from '@/calendar/lib/week';
import { adminScheduleView } from '@/calendar/views/view-stores';
import { useSchedulePeriod } from '@/calendar/views/use-schedule-period';
import { useClockCycle, useViewerTz, zoneNote } from '@/core/lib/clock';
import { emptyOf, pickedDate } from './day-schedule.helpers';
import { paneOf } from './admin-period.helpers';
import { useAdminReads } from './use-admin-reads';
import { useScheduleFilter } from './use-schedule-filter';

interface ListScope {
  date: string;
  tz: string;
  filter: TeacherFilter;
  now: Date;
}

/** The teachers' day agendas and the week's day counts; none before the read. */
function dayOf(data: ScheduleOverview | undefined, { date, ...scope }: ListScope) {
  if (!data) return { agendas: [], days: null };
  const days = dayCounts(data, { start: weekStart(date), tz: scope.tz }, scope.filter);
  return { agendas: teacherAgendas(data, { ...scope, view: 'day', start: date }), days };
}

/** The remembered period and day style; the day, filters and open sheets are this screen's. */
export function useDayScheduleScreen(initialDate: string | undefined) {
  const cycle = useClockCycle();
  const now = useNow();
  const tz = useViewerTz();
  // The viewer's days (docs/34): the windows, day buckets and clock are one zone.
  const p = useSchedulePeriod(adminScheduleView, {
    today: viewerToday(now, tz),
    initial: pickedDate(initialDate),
  });
  const dayStyle = useScheduleView(adminScheduleView, 'dayStyle');
  const [moving, setMoving] = useState<LessonView | null>(null);
  const [editing, setEditing] = useState<LessonView | null>(null);
  const reads = useAdminReads({ period: p.period, date: p.date, tz });
  const filters = useScheduleFilter(reads.teachers);
  const { overview } = reads;
  return {
    ...p,
    ...dayOf(overview.data, { date: p.date, tz, filter: filters.filter, now }),
    ...reads,
    tz,
    pane: paneOf(p.period, dayStyle),
    openDay: (date: string) => {
      p.setDate(date);
      p.setPeriod('day');
    },
    filters,
    moving,
    setMoving,
    editing,
    setEditing,
    action: useLessonAction(),
    inset: useTabBarInset(),
    details: useLessonDetails(overview.data?.lessons),
    empty: emptyOf(overview),
    subtitle: headerLine([zoneNote(tz)], reads.read, { cycle, tz }),
  };
}
