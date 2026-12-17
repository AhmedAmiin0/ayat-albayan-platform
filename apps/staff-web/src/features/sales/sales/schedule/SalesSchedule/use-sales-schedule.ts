import type { Can } from '@ab/client-core';
import { byScheduleStatus, type ScheduleStatus } from '@ab/schedule';
import { ACADEMY_TZ, zonedPartsIn } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { t, useNow, usePublicConfig } from '@ab/web-kit';
import { usePermissions } from '@/features/people/auth';
import { salesScheduleQuery, salesTeachersQuery } from '@/features/sales/sales/academy-api';
import type { SalesScheduleSearch } from '@/features/sales/sales/schedule/schedule-search.schemas';
import { emptyTitle, scheduleTabs } from '@/features/teaching/schedule';
import type { SalesScheduleProps } from './SalesSchedule.types';

const LESSON_RIGHTS = ['lessons.confirm', 'lessons.reschedule', 'lessons.cancel'] as const;

const headLine = (can: Can): string =>
  LESSON_RIGHTS.some((key) => can(key))
    ? t.sales.academySchedule.actHint
    : t.sales.academySchedule.readOnly;

const tabSearch = (tab: ScheduleStatus): SalesScheduleSearch => ({
  tab: tab === 'all' ? undefined : tab,
});

/** Only the set keys go to the URL, so today and the all tab stay out of it. */
const setOnly = (search: SalesScheduleSearch): SalesScheduleSearch =>
  Object.fromEntries(Object.entries(search).filter(([, v]) => v));

export function useSalesSchedule({ search, onSearch }: SalesScheduleProps) {
  const now = useNow();
  const { can } = usePermissions();
  const required = usePublicConfig().lesson_confirmation_required;
  // GET /sales/schedule reads `date` as the academy's Riyadh day (docs/34 b).
  const today = zonedPartsIn(now, ACADEMY_TZ).date;
  const date = search.date ?? today;
  const day = useQuery(salesScheduleQuery({ date, teacherId: search.teacherId }));
  const teachers = useQuery(salesTeachersQuery);
  const tab: ScheduleStatus = search.tab ?? 'all';
  const lessons = day.data?.lessons;
  const shown = byScheduleStatus(lessons ?? [], tab);
  const patch = (next: SalesScheduleSearch) => onSearch(setOnly({ ...search, ...next }));
  return {
    now,
    today,
    date,
    day,
    teachers: teachers.data,
    tab,
    tabs: scheduleTabs(lessons, required),
    shown,
    empty: emptyTitle({
      day: lessons,
      shown: shown.length,
      oneTeacher: search.teacherId !== undefined,
    }),
    headLine: headLine(can),
    patch,
    setTab: (next: ScheduleStatus) => patch(tabSearch(next)),
  };
}
