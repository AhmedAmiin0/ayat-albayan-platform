import { ACADEMY_TZ, zonedPartsIn } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { useNow } from '@ab/web-kit';
import { salesScheduleQuery, salesTeachersQuery } from '@/features/sales/sales/academy-api';
import type { SalesScheduleSearch } from '@/features/sales/sales/schedule/schedule-search';
import type { SalesScheduleProps } from './SalesSchedule.types';

export function useSalesSchedule({ search, onSearch }: SalesScheduleProps) {
  const now = useNow();
  // GET /sales/schedule reads `date` as an academy (Riyadh) day; times show in the viewer's zone.
  const today = zonedPartsIn(now, ACADEMY_TZ).date;
  const date = search.date ?? today;
  const day = useQuery(salesScheduleQuery({ date, teacherId: search.teacherId }));
  const teachers = useQuery(salesTeachersQuery);
  const patch = (next: SalesScheduleSearch) =>
    onSearch(Object.fromEntries(Object.entries({ ...search, ...next }).filter(([, v]) => v)));
  return {
    now,
    today,
    date,
    day,
    teachers: teachers.data ?? [],
    teacherId: search.teacherId ?? '',
    lessons: day.data?.lessons ?? [],
    onDate: (next: string | undefined) => patch({ date: next }),
    onTeacher: (id: string) => patch({ teacherId: id || undefined }),
  };
}
