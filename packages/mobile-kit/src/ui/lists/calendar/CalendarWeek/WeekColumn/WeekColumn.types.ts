import type { WeekGridView } from '@ab/client-core';
import type { TimedItem } from '@ab/schedule';
import type { CalendarWeekProps } from '../CalendarWeek.types';

/** What one day column draws: its blocks, the hours and «now» when it is on this day. */
export interface WeekColumnProps<L extends TimedItem> extends Pick<
  CalendarWeekProps<L>,
  'text' | 'group' | 'onItem' | 'onGroup'
> {
  day: WeekGridView<L>['days'][number];
  marks: number[];
  from: number;
  hour: number;
  now: number | null;
}
