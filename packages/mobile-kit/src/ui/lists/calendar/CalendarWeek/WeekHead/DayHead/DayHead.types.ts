import type { CalendarDayText } from '../../../calendar.types';

export interface DayHeadProps {
  date: string;
  text: CalendarDayText;
  onDay: (date: string) => void;
}
