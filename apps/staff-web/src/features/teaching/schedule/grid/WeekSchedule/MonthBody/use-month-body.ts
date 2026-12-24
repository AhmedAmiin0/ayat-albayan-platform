import type { BodyProps } from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule.types';
import { shownOf, withTeachers } from '@/features/teaching/schedule/view';

/** The month answer filtered like the overview: the picker lists the month's teachers. */
export function useMonthBody(props: BodyProps) {
  const data = props.month.data;
  const { all, shown } = shownOf(data && withTeachers(data), props.search);
  return {
    all,
    shown,
    count: data ? shown.length : undefined,
    openDay: (_lesson: unknown, date: string) => props.onDay(date),
  };
}
