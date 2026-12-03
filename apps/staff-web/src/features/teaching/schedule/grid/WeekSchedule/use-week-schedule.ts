import { weekWindowIn, zonedPartsIn } from '@ab/time';
import type { LessonView } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { currentWeekStart, useNow, useViewerTz } from '@ab/web-kit';
import { overviewQuery, proposalsQuery } from '@/features/teaching/schedule/api';
import { filterLessons } from '@/features/teaching/schedule/lesson/lessons';
import { boardRows, dayWindow, filterTeachers } from '@/features/teaching/schedule/overview';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import type { ScheduleView, WeekScheduleProps, WeekScheduleState } from './WeekSchedule.types';

function useScheduleView(search: ScheduleSearch) {
  const now = useNow();
  const tz = useViewerTz();
  const today = zonedPartsIn(now, tz).date;
  const day = search.view === 'day' ? (search.day ?? today) : null;
  const week = search.week ?? currentWeekStart(now, tz);
  const view: ScheduleView = { day, week, today, now };
  return { tz, view, window: day ? dayWindow(day, tz) : weekWindowIn(week, tz) };
}

function useOpenLesson(lessons: LessonView[]) {
  const proposals = useQuery(proposalsQuery);
  const [openId, setOpenId] = useState<string | null>(null);
  const byId = (l: LessonView) => l.id === openId;
  // A proposal's lesson may sit in another week than the one on screen.
  const open = lessons.find(byId) ?? proposals.data?.find(byId);
  return { open, onOpen: (l: LessonView) => setOpenId(l.id), onClose: () => setOpenId(null) };
}

export function useWeekSchedule({ search, onSearch }: WeekScheduleProps): WeekScheduleState {
  const { tz, view, window } = useScheduleView(search);
  const overview = useQuery(overviewQuery(window));
  const [notice, setNotice] = useState<string | null>(null);
  const all = overview.data?.teachers ?? [];
  const { program, gender, status, closed } = search;
  const teachers = filterTeachers(all, { program, gender, ids: search.teachers });
  const teacherIds = new Set(teachers.map((x) => x.id));
  const lessons = overview.data?.lessons ?? [];
  const shown = filterLessons(lessons, { status, showClosed: closed, teacherIds });
  const rows = boardRows(teachers, shown, tz);
  return {
    view,
    overview,
    all,
    shown,
    rows,
    rowLessons: rows.flatMap((r) => [...r.days.values()].flat()),
    ...useOpenLesson(lessons),
    notice,
    setNotice,
    patch: (p) => onSearch({ ...search, ...p }),
  };
}
