import type { CalendarDayText } from '../../calendar.types';

export interface WeekHeadProps {
  dates: string[];
  day: (date: string) => CalendarDayText;
  onDay: (date: string) => void;
}
