import { PeriodSwitch } from '@/features/teaching/schedule';
import { PERIODS } from './teacher-calendar.helpers';
import type { TeacherCalendarProps } from './TeacherCalendar.types';
import { useTeacherCalendar } from './use-teacher-calendar';

/** Her own day, week or month (R-TCH-02, R-SCH-01); the period stays in this browser. */
export function TeacherCalendar(props: TeacherCalendarProps) {
  const c = useTeacherCalendar(props);
  return PERIODS[c.period]({
    toggle: <PeriodSwitch value={c.period} onChange={c.choose} className="ms-auto" />,
    day: c.day,
    onDate: c.setDay,
    onDay: c.openDay,
  });
}
