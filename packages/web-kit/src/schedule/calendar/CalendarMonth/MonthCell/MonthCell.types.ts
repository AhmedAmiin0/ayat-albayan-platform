import type { ScheduleMonthDay } from '@ab/client-core';
import type { CalendarMonthProps } from '@ab/web-kit/schedule/calendar/CalendarMonth/CalendarMonth.types';

export interface MonthCellProps<L extends { id: string }> extends Pick<
  CalendarMonthProps<L>,
  'entry' | 'onLesson' | 'onDay'
> {
  cell: ScheduleMonthDay<L>;
}
