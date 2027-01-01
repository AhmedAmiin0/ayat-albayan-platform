import { periodWindow, type SchedulePeriod } from '@ab/schedule';
import { useMonthLessons, useOverview } from '@/calendar/overview/use-overview';
import { weekStart, weekWindow } from '@/calendar/lib/week';
import { teacherOptions } from './admin-period.helpers';

/**
 * The day and the week read the week's overview (one read for its seven days); the month reads
 * GET /lessons/month. Only the shown period's read runs.
 */
export function useAdminReads(o: { period: SchedulePeriod; date: string; tz: string }) {
  const month = o.period === 'month';
  const overview = useOverview(weekWindow(weekStart(o.date), o.tz), !month);
  const monthRead = useMonthLessons(periodWindow('month', o.date, o.tz), month);
  const read = month ? monthRead : overview;
  return {
    overview,
    month: monthRead,
    read,
    teachers: teacherOptions((month ? monthRead.data : overview.data)?.teachers ?? []),
  };
}
