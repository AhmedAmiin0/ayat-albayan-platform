import type { ScheduleMonthDay } from '@ab/client-core';
import type { TimedItem } from '@ab/schedule';
import type { CalendarDayText, CalendarItemText } from '../calendar.types';

export interface CalendarMonthProps<L extends TimedItem> {
  /** monthDays' whole weeks, with the rows last reported by onRows. */
  weeks: ScheduleMonthDay<L>[][];
  text: CalendarItemText<L>;
  day: (date: string) => CalendarDayText;
  onDay: (date: string) => void;
  /** The lines a day holds in the measured height, the «+n» row included. */
  onRows: (rows: number) => void;
  refresh?: { refreshing: boolean; onRefresh: () => void };
  testID?: string;
}

/** The sizes of a day cell for one text size. */
export interface MonthMetrics {
  weekdays: number;
  head: number;
  row: number;
}
