import { weekdayOf } from '@ab/time';
import { dayMonthLabel, t, useViewerTz } from '@ab/web-kit';
import { useLeaveLessonsOn } from '@/features/people/teachers';
import { entriesOf } from './week-agenda.helpers';
import type { WeekAgendaProps } from './WeekAgenda.types';

const weekday: Record<string, string> = t.enums.weekday;

export function useWeekAgenda({ days, today, rows }: WeekAgendaProps) {
  const withLeave = useLeaveLessonsOn();
  const tz = useViewerTz();
  return {
    /** One teacher's week needs no name on each day. */
    named: rows.length > 1,
    days: days.map((day) => {
      const label = `${weekday[String(weekdayOf(day))] ?? ''} ${dayMonthLabel(day)}`;
      const isToday = day === today;
      return {
        day,
        label,
        isToday,
        title: isToday ? `${label} · ${t.schedule.today}` : label,
        entries: entriesOf(rows, { day, tz, withLeave }),
      };
    }),
  };
}
