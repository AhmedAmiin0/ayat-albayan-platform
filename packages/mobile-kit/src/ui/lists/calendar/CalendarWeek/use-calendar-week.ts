import type { TimedItem } from '@ab/schedule';
import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useTabBarInset } from '../../../layout/tab-bar-inset';
import { hourHeight, hourMarks, minuteTop } from './calendar-week.helpers';
import type { CalendarWeekProps } from './CalendarWeek.types';

/**
 * The hour size for this text size, the hours drawn and where the grid opens. The opening offset
 * is kept from the first render: «now» moves every minute, and a changed contentOffset scrolls.
 */
export function useCalendarWeek<L extends TimedItem>({ view }: CalendarWeekProps<L>) {
  const { fontScale } = useWindowDimensions();
  const hour = hourHeight(fontScale);
  const { from, to } = view.hours;
  const [offset] = useState(() => ({ x: 0, y: minuteTop(view.scrollTo, { from, hour }) }));
  const nowOn = (date: string) => (view.now?.date === date ? view.now.minute : null);
  return {
    hour,
    from,
    height: (to - from) * hour,
    marks: hourMarks(view.hours),
    offset,
    end: useTabBarInset(),
    nowOn,
  };
}
