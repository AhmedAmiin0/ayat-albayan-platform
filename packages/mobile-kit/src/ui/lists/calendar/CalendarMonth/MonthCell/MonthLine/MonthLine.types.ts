import type { CalendarItemText } from '../../../calendar.types';

export interface MonthLineProps<L> {
  item: L;
  text: CalendarItemText<L>;
}
