import type { WeekGridView } from '@ab/client-core';
import type { DayLayout, TimedItem } from '@ab/schedule';
import type { CalendarEntry } from '@ab/web-kit/schedule/calendar/calendar.types';
import type { OpenGroup } from '@ab/web-kit/schedule/calendar/CalendarWeek/CalendarWeek.types';

export interface DayColumnProps<L extends TimedItem> {
  day: DayLayout<L>;
  view: WeekGridView<L>;
  entry: (item: L) => CalendarEntry;
  onLesson: (item: L) => void;
  onGroup: (group: OpenGroup<L>) => void;
}
