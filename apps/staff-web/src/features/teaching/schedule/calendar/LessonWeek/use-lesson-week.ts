import { weekGrid } from '@ab/client-core';
import { periodDays } from '@ab/schedule';
import { t, teacherLabel, useClock, useLessonStatusText, useViewerTz } from '@ab/web-kit';
import { lessonEntry } from '@/features/teaching/schedule/calendar/calendar-entry';
import type { CalendarLesson } from '@/features/teaching/schedule/calendar/calendar-entry.types';
import type { LessonWeekProps } from './LessonWeek.types';

/** Side by side at most on the web; a fourth lesson at a time joins the «+n» block. */
const MAX_COLUMNS = 3;

export function useLessonWeek<L extends CalendarLesson>(props: LessonWeekProps<L>) {
  const tz = useViewerTz();
  const words = useLessonStatusText();
  const clock = useClock();
  return {
    view: weekGrid({
      lessons: props.lessons,
      dates: periodDays('week', props.date),
      zone: tz,
      maxColumns: MAX_COLUMNS,
      now: props.now,
      windows: props.windows ?? [],
    }),
    entry: lessonEntry<L>({ words, clock, tz, teacher: (l) => teacherLabel(l.teacher) }),
    empty: props.lessons.length === 0 ? t.schedule.empty : '',
  };
}
