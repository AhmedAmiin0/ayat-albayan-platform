import { weekGrid } from '@ab/client-core';
import { periodDays } from '@ab/schedule';
import { useState } from 'react';
import { useNow, type CalendarGroup } from '@ab/mobile-kit';
import { useClockCycle } from '@/core/lib/clock';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import { calendarText, dayHead, groupSpoken, hourLabel } from '@/calendar/views/calendar-text';
import { emptyNoteOf } from '@/calendar/views/empty-note';
import { useKeptDate } from '@/calendar/views/use-kept-date';
import type { WeekLesson, WeekPaneProps } from './WeekPane.types';

/** The phone week: one block per time (maxColumns 1), its words, and the open group of lessons. */
export function useWeekPane<L extends WeekLesson>(props: WeekPaneProps<L>) {
  const cycle = useClockCycle();
  const status = useLessonStatusText();
  const now = useNow();
  const [group, setGroup] = useState<CalendarGroup<L> | null>(null);
  const { tz, today } = props;
  const view = weekGrid({
    lessons: props.lessons,
    dates: periodDays('week', useKeptDate(props.date, props.updating === true)),
    zone: tz,
    maxColumns: 1,
    now,
    windows: props.windows,
  });
  const empty = view.days.every((d) => d.count === 0);
  return {
    note: emptyNoteOf(empty, props),
    view,
    text: calendarText({ tz, cycle, status, teacher: props.teacher, word: props.word }),
    day: (date: string) => dayHead(date, today),
    hour: (hour: number) => hourLabel(hour, cycle),
    groupLabel: (g: CalendarGroup<L>) => groupSpoken(g, cycle),
    group,
    openGroup: setGroup,
    closeGroup: () => setGroup(null),
    openFromGroup: (lesson: L) => {
      setGroup(null);
      props.onOpen(lesson);
    },
  };
}
