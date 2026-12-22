import type { LessonView, ScheduleOverview } from '@ab/schedule';
import { useState } from 'react';
import { useNow, useTabBarInset } from '@ab/mobile-kit';
import { useFollowingDay } from '@/core/lib/time/use-following-day';
import { useLessonAction } from '@/today';
import { headerLine } from '@/calendar/agenda/agenda';
import { useLessonDetails } from '@/calendar/details/use-lesson-details';
import {
  dayCounts,
  teacherAgendas,
  type ScheduleView,
  type TeacherFilter,
} from '@/calendar/overview/overview';
import { ALL_TEACHERS, filterChips, filterCount } from '@/calendar/overview/schedule-filter';
import { useOverview } from '@/calendar/overview/use-overview';
import { viewerToday, weekStart, weekWindow } from '@/calendar/lib/week';
import { useClockCycle, useViewerTz, zoneNote } from '@/core/lib/clock';
import { emptyOf, pickedDate } from './day-schedule.helpers';

interface ListScope {
  date: string;
  tz: string;
  view: ScheduleView;
  filter: TeacherFilter;
  now: Date;
}

/** The teachers' agendas and, in the day view, the week's day counts; none before the read. */
function listOf(data: ScheduleOverview | undefined, { date, ...scope }: ListScope) {
  if (!data) return { agendas: [], days: null };
  const start = weekStart(date);
  const day = scope.view === 'day';
  return {
    agendas: teacherAgendas(data, { ...scope, start: day ? date : start }),
    days: day ? dayCounts(data, { start, tz: scope.tz }, scope.filter) : null,
  };
}

function useScheduleFilter() {
  const [filter, setFilter] = useState<TeacherFilter>(ALL_TEACHERS);
  const [open, setOpen] = useState(false);
  return {
    filter,
    setFilter,
    open,
    show: () => setOpen(true),
    hide: () => setOpen(false),
    count: filterCount(filter),
    chips: filterChips(filter, setFilter),
  };
}

/** The week is fetched once; the day, view, filter and open sheets are this screen's state. */
export function useDayScheduleScreen(initialDate: string | undefined) {
  const cycle = useClockCycle();
  const now = useNow();
  const tz = useViewerTz();
  // The viewer's days (docs/34): the overview window, day buckets and clock are one zone.
  const today = viewerToday(now, tz);
  const [date, setDate] = useFollowingDay(today, pickedDate(initialDate));
  const [view, setView] = useState<ScheduleView>('day');
  const [moving, setMoving] = useState<LessonView | null>(null);
  const [editing, setEditing] = useState<LessonView | null>(null);
  const filters = useScheduleFilter();
  const overview = useOverview(weekWindow(weekStart(date), tz));
  return {
    ...listOf(overview.data, { date, tz, view, filter: filters.filter, now }),
    today,
    date,
    setDate,
    view,
    setView,
    filters,
    moving,
    setMoving,
    editing,
    setEditing,
    overview,
    action: useLessonAction(),
    inset: useTabBarInset(),
    details: useLessonDetails(overview.data?.lessons),
    empty: emptyOf(overview),
    subtitle: headerLine([zoneNote(tz)], overview, { cycle, tz }),
  };
}
