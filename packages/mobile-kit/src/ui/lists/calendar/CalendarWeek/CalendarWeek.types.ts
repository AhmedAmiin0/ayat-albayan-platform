import type { WeekGridView } from '@ab/client-core';
import type { TimedItem } from '@ab/schedule';
import type { CalendarDayText, CalendarItemText } from '../calendar.types';

/** Lessons that share one block: their day and wall minutes. */
export interface CalendarGroup<L> {
  items: L[];
  date: string;
  start: number;
  end: number;
}

export interface CalendarWeekProps<L extends TimedItem> {
  /** weekGrid's days, hours, now and first scroll; a phone passes maxColumns 1. */
  view: WeekGridView<L>;
  text: CalendarItemText<L>;
  day: (date: string) => CalendarDayText;
  /** An hour of the axis on the viewer's 12 or 24 hour clock. */
  hour: (hour: number) => string;
  /** The spoken name of a block of several lessons. */
  group: (group: CalendarGroup<L>) => string;
  onItem: (item: L) => void;
  onGroup: (group: CalendarGroup<L>) => void;
  onDay: (date: string) => void;
  /** Pull to refresh on the grid's one scroll. */
  refresh?: { refreshing: boolean; onRefresh: () => void };
  testID?: string;
}
