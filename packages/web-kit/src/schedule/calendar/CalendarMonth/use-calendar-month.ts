import { useRef } from 'react';
import { useFreeHeight } from '@ab/web-kit/schedule/calendar/use-free-height';
import type { CalendarMonthProps } from './CalendarMonth.types';

export function useCalendarMonth<L extends { id: string }>(props: CalendarMonthProps<L>) {
  const root = useRef<HTMLDivElement>(null);
  const minHeight = useFreeHeight(root);
  return {
    root,
    heads: props.weeks[0] ?? [],
    style: minHeight === undefined ? undefined : { minHeight },
  };
}
