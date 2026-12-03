import { type } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import type { AgendaItem } from '@/calendar/overview/overview';
import { teacherMeta, timeOffLine, windowsLine } from '@/calendar/overview/overview-text';
import type { TeacherHeaderProps } from './TeacherHeader.types';

const faint = {
  fontFamily: type.ui[400],
  fontSize: type.size.xs,
  lineHeight: type.lineHeight(type.size.xs),
};

const isLesson = (i: AgendaItem): boolean => i.kind === 'lesson';

/** The header's faint lines: the teacher's facts, the day's windows, time off, no lessons. */
export function useTeacherHeader({ agenda, showWindows }: TeacherHeaderProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  return {
    teacher: agenda.teacher,
    meta: teacherMeta(agenda.teacher),
    available: showWindows ? windowsLine(agenda.windows, cycle, tz) : null,
    timeOff: agenda.timeOff.map((off) => ({ id: off.id, line: timeOffLine(off, cycle) })),
    noLessons: !agenda.items.some(isLesson),
    faint,
  };
}
