import { useScheduleView } from '@ab/client-core';
import { periodWindow } from '@ab/schedule';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useNow, usePullRefresh } from '@ab/mobile-kit';
import { salesScheduleView, useLessonDetails, useSchedulePeriod } from '@/calendar';
import { useViewerTz } from '@/core/lib/clock';
import { useSalesRange, useSalesSchedule, useSalesTeachers } from '@/sales/sales/lib/sales-api';
import { routeDate, salesRead, salesToday, teacherPills } from './sales-schedule.helpers';

/**
 * The day is a Riyadh day (docs/34 §4: GET /sales/schedule `?date`), polled each minute only while
 * shown; the week and the month are the viewer's days from GET /sales/schedule/range, read once.
 */
export function useSalesScheduleScreen() {
  const params = useLocalSearchParams<{ teacherId?: string; date?: string }>();
  const tz = useViewerTz();
  const today = salesToday(useScheduleView(salesScheduleView, 'period'), { now: useNow(), tz });
  const p = useSchedulePeriod(salesScheduleView, { today, initial: routeDate(params.date) });
  const [teacherId, setTeacherId] = useState(params.teacherId ?? '');
  const isDay = p.period === 'day';
  const day = useSalesSchedule({ date: p.date, teacherId }, isDay);
  const range = useSalesRange(periodWindow(p.period, p.date, tz), teacherId, !isDay);
  const read = salesRead(p.period, { day, range });
  const lessons = read.data?.lessons;
  return {
    ...p,
    tz,
    teacherId,
    setTeacherId,
    pills: teacherPills(useSalesTeachers().data, params.teacherId),
    day,
    range,
    read,
    lessons,
    pull: usePullRefresh(read.refetch),
    details: useLessonDetails(lessons),
    openDay: (date: string) => {
      p.setDate(date);
      p.setPeriod('day');
    },
  };
}
