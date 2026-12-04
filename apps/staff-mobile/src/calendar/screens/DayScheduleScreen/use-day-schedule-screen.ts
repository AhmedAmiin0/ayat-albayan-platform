import type { ScheduleView } from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import { useState } from 'react';
import { useTabBarInset, useNow } from '@ab/mobile-kit';
import { useFollowingDay } from '@/core/lib/time/use-following-day';
import { useLessonAction } from '@/today';
import { headerLine } from '@/calendar/agenda/agenda';
import { useLessonDetails } from '@/calendar/details/use-lesson-details';
import type { TeacherFilter } from '@/calendar/overview/overview';
import { useOverview } from '@/calendar/overview/use-overview';
import { viewerToday, weekStart, weekWindow } from '@/calendar/lib/week';
import { useClockCycle, useViewerTz, zoneNote } from '@/core/lib/clock';
import { agendaSections, ALL, linkedDate, scheduleAgendas } from './day-schedule.helpers';

export function useDayScheduleScreen(initialDate?: string) {
  const cycle = useClockCycle();
  const now = useNow();
  const tz = useViewerTz();
  // The viewer's days (docs/34): the overview window, day buckets and clock are one zone.
  const today = viewerToday(now, tz);
  const [date, setDate] = useFollowingDay(today, linkedDate(initialDate));
  const [view, setView] = useState<ScheduleView>('day');
  const [filter, setFilter] = useState<TeacherFilter>(ALL);
  const [moving, setMoving] = useState<LessonView | null>(null);
  const [editing, setEditing] = useState<LessonView | null>(null);
  const start = weekStart(date);
  const overview = useOverview(weekWindow(start, tz));
  const agendas = scheduleAgendas(overview.data, { date, start, tz, view, filter, now });
  return {
    tz, today, date, setDate, view, setView, filter, setFilter, start, overview,
    moving, setMoving, editing, setEditing,
    action: useLessonAction(),
    inset: useTabBarInset(),
    details: useLessonDetails(overview.data?.lessons),
    sections: agendaSections(agendas),
    subtitle: headerLine([zoneNote(tz)], overview, { cycle, tz }),
    refetch: () => void overview.refetch(),
  };
}
