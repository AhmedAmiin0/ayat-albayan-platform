import { monthDays } from '@ab/client-core';
import { t, teacherLabel, useClock, useLessonStatusText, useViewerTz } from '@ab/web-kit';
import { lessonEntry } from '@/features/teaching/schedule/calendar/calendar-entry';
import type { CalendarLesson } from '@/features/teaching/schedule/calendar/calendar-entry.types';
import type { LessonMonthProps } from './LessonMonth.types';

/** Three lessons and «+n», or four when they fit: the lines a desktop cell holds. */
const ROWS = 4;

export function useLessonMonth<L extends CalendarLesson>(props: LessonMonthProps<L>) {
  const tz = useViewerTz();
  const words = useLessonStatusText();
  const clock = useClock();
  const { date, today, lessons } = props;
  return {
    weeks: monthDays({ date, today, lessons, zone: tz, rows: ROWS }),
    entry: lessonEntry<L>({
      words,
      clock,
      tz,
      teacher: (l) => teacherLabel(l.teacher),
      word: props.word,
    }),
    empty: lessons.length === 0 ? t.teacherSchedule.noLessonsMonth : '',
  };
}
