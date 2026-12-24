import type { TimedItem } from '@ab/schedule';
import { useState } from 'react';
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native';
import { cellHeight, monthMetrics, monthRows } from './calendar-month.helpers';
import type { CalendarMonthProps } from './CalendarMonth.types';

/** The month fills the free height: each day's size, and its rows reported once measured. */
export function useCalendarMonth<L extends TimedItem>({ weeks, onRows }: CalendarMonthProps<L>) {
  const { fontScale } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const size = monthMetrics(fontScale);
  const cellOf = (h: number) => cellHeight(h, { weeks: weeks.length, size });
  const onLayout = (e: LayoutChangeEvent) => {
    const measured = e.nativeEvent.layout.height;
    setHeight(measured);
    onRows(monthRows(cellOf(measured), size));
  };
  return {
    onLayout,
    cell: cellOf(height),
    weekdays: weeks[0] ?? [],
    size,
  };
}
