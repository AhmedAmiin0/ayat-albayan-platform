import type { TimedItem } from '@ab/schedule';
import type { CalendarEntry } from '@ab/web-kit/schedule/calendar/calendar.types';
import type { OpenGroup } from '@ab/web-kit/schedule/calendar/CalendarWeek/CalendarWeek.types';

export interface GroupListProps<L extends TimedItem> {
  group: OpenGroup<L>;
  entry: (item: L) => CalendarEntry;
  onPick: (item: L) => void;
  onClose: () => void;
}
