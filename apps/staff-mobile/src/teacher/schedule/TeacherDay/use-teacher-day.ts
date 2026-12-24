import { agendaDays, availabilityLine } from '@/calendar';
import { useClockCycle } from '@/core/lib/clock';
import { t, useTabBarInset } from '@ab/mobile-kit';
import type { TeacherDayProps } from './TeacherDay.types';

/** Her day's open lessons and its availability line; an empty day says so. */
export function useTeacherDay({ s }: TeacherDayProps) {
  const cycle = useClockCycle();
  const [day = { date: s.date, lessons: [] }] = agendaDays(s.shown, s.date, s.tz);
  const line = availabilityLine(s.grid, { date: s.date, teacherTz: s.teacherTz, cycle });
  return {
    day,
    inset: useTabBarInset(),
    available: day.lessons.length === 0 ? t.teacherSchedule.noLessonsDay : line,
  };
}
