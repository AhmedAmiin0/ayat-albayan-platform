import type { AdminPaneProps } from './AdminPane.types';
import {
  compactDayOf,
  monthLessonsOf,
  monthTeacherName,
  weekLessonsOf,
  weekWindowsOf,
} from '@/calendar/screens/DayScheduleScreen/admin-period.helpers';

/** The filtered lessons of the pane shown, from the week's overview or the month read. */
export function useAdminPane({ s }: AdminPaneProps) {
  const { filter } = s.filters;
  const week = s.overview.data;
  return {
    day: compactDayOf(week, { date: s.date, tz: s.tz, filter }),
    week: weekLessonsOf(week, filter),
    windows: weekWindowsOf(week, filter),
    month: monthLessonsOf(s.month.data, filter),
    monthTeacher: monthTeacherName(s.month.data?.teachers ?? []),
    refresh: () => void s.read.refetch(),
  };
}
