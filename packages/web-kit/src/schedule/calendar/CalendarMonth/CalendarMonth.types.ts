import type { ScheduleMonthDay } from '@ab/client-core';
import type { CalendarEntry } from '@ab/web-kit/schedule/calendar/calendar.types';

export interface CalendarMonthProps<L extends { id: string }> {
  /** Whole weeks of the month, each cell with its first lines, from monthDays. */
  weeks: ScheduleMonthDay<L>[][];
  entry: (item: L) => CalendarEntry;
  /** A line opens its lesson, or its day when the caller has no lesson sheet for it. */
  onLesson: (item: L, date: string) => void;
  /** A day number or its «+n» opens that day. */
  onDay: (date: string) => void;
  /** The grid's name; the month calendar by default. */
  label?: string;
}
