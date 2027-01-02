import { monthDays } from '@ab/client-core';
import { useState } from 'react';
import { useClockCycle } from '@/core/lib/clock';
import { useLessonStatusText } from '@/core/ui/feedback/lesson-status';
import { calendarText, dayHead } from '@/calendar/views/calendar-text';
import { emptyNoteOf } from '@/calendar/views/empty-note';
import { useKeptDate } from '@/calendar/views/use-kept-date';
import type { MonthLesson, MonthPaneProps } from './MonthPane.types';

/** Lines a day holds before the month is measured. */
const FIRST_ROWS = 3;

/** The month's weeks with as many lines a day as the measured cells hold. */
export function useMonthPane<L extends MonthLesson>(props: MonthPaneProps<L>) {
  const cycle = useClockCycle();
  const status = useLessonStatusText();
  const [rows, setRows] = useState(FIRST_ROWS);
  const { tz, today } = props;
  const date = useKeptDate(props.date, props.updating === true);
  const weeks = monthDays({ date, today, lessons: props.lessons, zone: tz, rows });
  const empty = weeks.flat().every((cell) => cell.total === 0);
  return {
    note: emptyNoteOf(empty, props),
    weeks,
    text: calendarText({ tz, cycle, status, teacher: props.teacher, word: props.word }),
    day: (date: string) => dayHead(date, today),
    setRows,
  };
}
