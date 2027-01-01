import { useScheduleView } from '@ab/client-core';
import type { SalesScheduleLesson } from '@ab/shared';
import { periodWindow, type ScheduleStatus } from '@ab/schedule';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNow, usePublicConfig, useViewerTz } from '@ab/web-kit';
import { usePermissions } from '@/features/people/auth';
import {
  salesRangeQuery,
  salesScheduleQuery,
  salesTeachersQuery,
} from '@/features/sales/sales/academy-api';
import { salesNav, salesScheduleView, salesToday } from '@/features/sales/sales/schedule/period';
import type { SalesScheduleSearch } from '@/features/sales/sales/schedule/schedule-search.schemas';
import { dayParts, headLine, NAV_NOTE, setOnly, tabSearch } from './sales-schedule.helpers';
import type { SalesScheduleProps } from './SalesSchedule.types';

export function useSalesSchedule({ search, onSearch }: SalesScheduleProps) {
  const now = useNow();
  const tz = useViewerTz();
  const { can } = usePermissions();
  const required = usePublicConfig().lesson_confirmation_required;
  const saved = useScheduleView(salesScheduleView, 'period');
  const period = search.period ?? saved;
  const today = salesToday(period, { now, tz });
  const date = search.date ?? today;
  const { teacherId } = search;
  const isDay = period === 'day';
  // GET /sales/schedule reads `date` as the academy's Riyadh day (docs/34 b).
  const day = useQuery({ ...salesScheduleQuery({ date, teacherId }), enabled: isDay });
  const window = periodWindow(period, date, tz);
  const range = useQuery({ ...salesRangeQuery({ ...window, teacherId }), enabled: !isDay });
  const teachers = useQuery(salesTeachersQuery);
  const [openId, setOpenId] = useState<string | null>(null);
  const tab: ScheduleStatus = search.tab ?? 'all';
  const patch = (next: SalesScheduleSearch) => onSearch(setOnly({ ...search, ...next }));
  const oneTeacher = teacherId !== undefined;
  const nav = salesNav({ period, date, today, store: salesScheduleView, patch });
  return {
    ...{ now, today, date, period, day, range, tab, patch },
    ...dayParts({ lessons: day.data?.lessons, tab, required, oneTeacher }),
    teachers: teachers.data,
    headLine: headLine(can),
    nav,
    periodNav: { period, date, today, note: NAV_NOTE[period], ...nav },
    setTab: (next: ScheduleStatus) => patch(tabSearch(next)),
    setTeacher: (id: string) => patch({ teacherId: id || undefined }),
    open: range.data?.lessons.find((l) => l.id === openId),
    openLesson: (lesson: SalesScheduleLesson) => setOpenId(lesson.id),
    closeLesson: () => setOpenId(null),
  };
}
