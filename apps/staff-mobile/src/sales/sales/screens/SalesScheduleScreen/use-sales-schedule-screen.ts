import type { SalesScheduleLesson } from '@ab/shared';
import { localizedName } from '@ab/core';
import { useViewerTz } from '@/core/lib/clock';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useLessonDetails, riyadhToday } from '@/calendar';
import { locale, t, useNow, usePullRefresh } from '@ab/mobile-kit';
import { useFollowingDay } from '@/core/lib/time/use-following-day';
import { useSalesSchedule, useSalesTeachers } from '@/sales/sales/lib/sales-api';
import {
  byScheduleStatus,
  SCHEDULE_STATUSES,
  scheduleStatusCounts,
  type ScheduleStatus,
} from '@ab/schedule';
import { statusPill } from '@/sales/sales/lib/schedule-status';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A `date` param opens that day only when it is a plain YYYY-MM-DD. */
const pickedDay = (date: string | undefined) => (date && DATE.test(date) ? date : undefined);

/** One pill per status, each with the day's count once the day has loaded. */
function useStatusPills(lessons: SalesScheduleLesson[] | undefined) {
  const counts = scheduleStatusCounts(lessons ?? []);
  const statusText = useLessonStatusText();
  return SCHEDULE_STATUSES.map((value) => ({
    value,
    count: lessons ? counts[value] : undefined,
    ...statusPill(value, statusText),
  }));
}

/** These pills already say the status, so the rows do not repeat it. */
const hidesStatus = (status: ScheduleStatus) => status === 'scheduled' || status === 'confirmed';

/** A status pill that hides the day's lessons says so; else the day (or teacher's day) is empty. */
function emptyTitle(status: ScheduleStatus, all: readonly unknown[], teacherId: string): string {
  const s = t.sales.academySchedule;
  if (status !== 'all' && all.length > 0) return s.status.empty;
  return teacherId ? s.emptyTeacher : s.empty;
}

/** The teacher she came for leads (from the params, so the pills never reorder on a tap). */
function useTeacherPills(first: string | undefined) {
  const list = useSalesTeachers().data ?? [];
  const ordered = [
    ...list.filter((tc) => tc.id === first),
    ...list.filter((tc) => tc.id !== first),
  ];
  return [
    { value: '', label: t.schedule.allTeachers },
    ...ordered.map((tc) => ({
      value: tc.id,
      label: localizedName({ ar: tc.name, en: tc.name_en }, locale),
    })),
  ];
}

export function useSalesScheduleScreen() {
  const params = useLocalSearchParams<{ teacherId?: string; date?: string }>();
  // academy day (docs/34 b): GET /sales/schedule `?date` is a Riyadh day.
  const today = riyadhToday(useNow());
  const [date, setDate] = useFollowingDay(today, pickedDay(params.date));
  const [teacherId, setTeacherId] = useState(params.teacherId ?? '');
  const [status, setStatus] = useState<ScheduleStatus>('all');
  const day = useSalesSchedule(date, teacherId);
  const pull = usePullRefresh(day.refetch);
  const details = useLessonDetails(day.data?.lessons);
  const all = day.data?.lessons ?? [];
  return {
    tz: useViewerTz(),
    today,
    date,
    setDate,
    teachers: useTeacherPills(params.teacherId),
    teacherId,
    setTeacherId,
    statuses: useStatusPills(day.data?.lessons),
    status,
    setStatus,
    day,
    pull,
    details,
    hideStatus: hidesStatus(status),
    lessons: byScheduleStatus(all, status),
    emptyTitle: emptyTitle(status, all, teacherId),
    retry: () => void day.refetch(),
  };
}
