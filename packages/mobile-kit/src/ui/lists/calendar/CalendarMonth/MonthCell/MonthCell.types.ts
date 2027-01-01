import type { ScheduleMonthDay } from '@ab/client-core';
import type { TimedItem } from '@ab/schedule';
import type { CalendarDayText, CalendarItemText } from '../../calendar.types';
import type { MonthMetrics } from '../CalendarMonth.types';

export interface MonthCellProps<L extends TimedItem> {
  cell: ScheduleMonthDay<L>;
  text: CalendarItemText<L>;
  day: CalendarDayText;
  size: MonthMetrics;
  onDay: (date: string) => void;
}
