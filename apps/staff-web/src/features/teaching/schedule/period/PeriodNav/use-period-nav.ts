import { weekStart } from '@ab/time';
import { periodTitle } from '@/features/teaching/schedule/period/period-text';
import type { PeriodNavProps } from './PeriodNav.types';

const TITLE_DATE = { day: (d: string) => d, week: weekStart, month: (d: string) => d } as const;

export function usePeriodNav({ period, date }: PeriodNavProps) {
  return { title: periodTitle(period, TITLE_DATE[period](date)) };
}
