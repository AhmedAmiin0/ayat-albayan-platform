import type { TimedItem } from '@ab/schedule';
import { useState } from 'react';
import { type LayoutChangeEvent, useWindowDimensions } from 'react-native';
import { useTabBarInset } from '../../../layout/tab-bar-inset';
import { cellHeight, monthMetrics, monthRows } from './calendar-month.helpers';
import type { CalendarMonthProps } from './CalendarMonth.types';

/**
 * The month fills the free height above the floating tab bar: each day's size, and its rows
 * reported once measured.
 */
export function useCalendarMonth<L extends TimedItem>({ weeks, onRows }: CalendarMonthProps<L>) {
  const { fontScale } = useWindowDimensions();
  const bar = useTabBarInset();
  const [height, setHeight] = useState(0);
  const size = monthMetrics(fontScale);
  const cellOf = (h: number) => cellHeight(Math.max(0, h - bar), { weeks: weeks.length, size });
  const onLayout = (e: LayoutChangeEvent) => {
    const measured = e.nativeEvent.layout.height;
    setHeight(measured);
    onRows(monthRows(cellOf(measured), size));
  };
  return {
    onLayout,
    cell: cellOf(height),
    weekdays: weeks[0] ?? [],
    end: bar,
    size,
  };
}
