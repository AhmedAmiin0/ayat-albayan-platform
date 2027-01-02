import { agendaDays, availabilityLine } from '@/calendar';
import { useClockCycle } from '@/core/lib/clock';
import { heldReportChip } from '@/core/lib/reports';
import { t, useTabBarInset } from '@ab/mobile-kit';
import type { TeacherDayProps } from './TeacherDay.types';

/** The API never offers a teacher `reschedule`, so this is a no-op. */
const noMove = () => undefined;

/** An empty day says so and keeps her free hours, as the old week list showed every day. */
const emptyLine = (line: string | null) =>
  [t.teacherSchedule.noLessonsDay, line].filter(Boolean).join(t.common.listSeparator);

/** Her day's open lessons and its availability line. */
export function useTeacherDay({ s }: TeacherDayProps) {
  const cycle = useClockCycle();
  const [day = { date: s.date, lessons: [] }] = agendaDays(s.shown, s.date, s.tz);
  const line = availabilityLine(s.grid, { date: s.date, teacherTz: s.teacherTz, cycle });
  return {
    day,
    inset: useTabBarInset(),
    noMove,
    word: heldReportChip(s.now),
    available: day.lessons.length === 0 ? emptyLine(line) : line,
  };
}
