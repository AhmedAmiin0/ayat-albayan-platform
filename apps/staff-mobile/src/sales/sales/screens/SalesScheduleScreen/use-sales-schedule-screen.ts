import { periodWindow } from '@ab/schedule';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useNow, usePullRefresh } from '@ab/mobile-kit';
import { riyadhToday, salesScheduleView, useLessonDetails, useSchedulePeriod } from '@/calendar';
import { useViewerTz } from '@/core/lib/clock';
import { useSalesRange, useSalesSchedule, useSalesTeachers } from '@/sales/sales/lib/sales-api';
import { routeDate, salesRead, teacherPills } from './sales-schedule.helpers';

/**
 * The day is a Riyadh day (docs/34 §4: GET /sales/schedule `?date`), polled each minute; the week
 * and the month are the viewer's days from GET /sales/schedule/range, read once.
 */
export function useSalesScheduleScreen() {
  const params = useLocalSearchParams<{ teacherId?: string; date?: string }>();
  const tz = useViewerTz();
  const p = useSchedulePeriod(salesScheduleView, {
    today: riyadhToday(useNow()),
    initial: routeDate(params.date),
  });
  const [teacherId, setTeacherId] = useState(params.teacherId ?? '');
  const day = useSalesSchedule(p.date, teacherId);
  const range = useSalesRange(periodWindow(p.period, p.date, tz), teacherId, p.period !== 'day');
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
