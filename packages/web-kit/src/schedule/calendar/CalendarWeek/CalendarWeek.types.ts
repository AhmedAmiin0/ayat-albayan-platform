import type { WeekGridView } from '@ab/client-core';
import type { GroupBlock, TimedItem } from '@ab/schedule';
import type { CalendarEntry } from '@ab/web-kit/schedule/calendar/calendar.types';

export interface CalendarWeekProps<L extends TimedItem> {
  /** The days, hours, now and first scroll, from weekGrid. */
  view: WeekGridView<L>;
  /** How a lesson reads: time, students, teacher and status. */
  entry: (item: L) => CalendarEntry;
  /** A block, or a row of a group's list, opens its lesson. */
  onLesson: (item: L) => void;
  /** A day head opens that day. */
  onDay: (date: string) => void;
  /** The grid's name; the week calendar by default. */
  label?: string;
}

/** The group whose list is open, with its day. */
export interface OpenGroup<L> {
  date: string;
  block: GroupBlock<L>;
}
