import { isCurrentPeriod } from '@ab/schedule';
import { weekStart } from '@ab/time';
import { NAV_WORDS, periodTitle } from '@/features/teaching/schedule/period/period-text';
import type { PeriodNavProps } from './PeriodNav.types';

const TITLE_DATE = { day: (d: string) => d, week: weekStart, month: (d: string) => d } as const;

export function usePeriodNav({ period, date, today, onStep }: PeriodNavProps) {
  return {
    title: periodTitle(period, TITLE_DATE[period](date)),
    words: NAV_WORDS[period],
    atToday: isCurrentPeriod(period, date, today),
    prev: () => onStep(-1),
    next: () => onStep(1),
  };
}
