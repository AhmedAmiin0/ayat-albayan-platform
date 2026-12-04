import type { LessonView } from '@ab/schedule';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { t, useNow } from '@ab/mobile-kit';
import { useFollowingDay } from '@/core/lib/time/use-following-day';
import { agendaDays, availabilityLine, headerLine } from '@/calendar/agenda/agenda';
import { useLessonDetails } from '@/calendar/details/use-lesson-details';
import { useAvailability, useTeacher, useWeekLessons } from '@/calendar/lib/queries';
import { viewerToday, weekStart, weekWindow } from '@/calendar/lib/week';
import { useClockCycle, useViewerTz, zoneNote } from '@/core/lib/clock';
import { teacherHeader } from './teacher-header';

export function useTeacherCalendarScreen() {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  // The viewer's days (docs/34): week window, day buckets and clock are one zone.
  const today = viewerToday(useNow(), tz);
  const [start, setStart] = useFollowingDay(weekStart(today));
  const lessons = useWeekLessons({ ...weekWindow(start, tz), teacherId: id });
  const teacher = useTeacher(id);
  const grid = useAvailability(id);
  const [moving, setMoving] = useState<LessonView | null>(null);
  const [editing, setEditing] = useState<LessonView | null>(null);
  const loaded = lessons.data !== undefined;
  const days = agendaDays(lessons.data ?? [], start, tz);
  const { title, teacherTz } = teacherHeader(teacher.data);
  return {
    cycle, today, start, setStart, lessons, grid, moving, setMoving, editing, setEditing,
    details: useLessonDetails(lessons.data),
    title,
    subtitle: headerLine([t.calendar.teacherCalendar, zoneNote(tz)], lessons, { cycle, tz }),
    days: loaded ? days : [],
    noLessons: loaded && days.every((d) => d.lessons.length === 0),
    refresh: () => {
      void lessons.refetch();
      void grid.refetch();
    },
    available: (date: string) =>
      availabilityLine(grid.data ?? [], { date, teacherTz, cycle }),
  };
}
