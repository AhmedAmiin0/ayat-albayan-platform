import type { TimedItem } from '@ab/schedule';
import { useWindowDimensions } from 'react-native';
import { hourHeight, hourMarks, minuteTop } from './calendar-week.helpers';
import type { CalendarWeekProps } from './CalendarWeek.types';

/** The hour size for this text size, the hours drawn and where the grid opens. */
export function useCalendarWeek<L extends TimedItem>({ view }: CalendarWeekProps<L>) {
  const { fontScale } = useWindowDimensions();
  const hour = hourHeight(fontScale);
  const { from, to } = view.hours;
  const nowOn = (date: string) => (view.now?.date === date ? view.now.minute : null);
  return {
    hour,
    from,
    height: (to - from) * hour,
    marks: hourMarks(view.hours),
    offset: { x: 0, y: minuteTop(view.scrollTo, { from, hour }) },
    nowOn,
  };
}
