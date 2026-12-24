import { isCurrentPeriod } from '@ab/schedule';
import { NAV_WORDS } from '@/features/teaching/schedule/period/period-text';
import type { PeriodStepsProps } from './PeriodSteps.types';

export function usePeriodSteps({ period, date, today, onStep }: PeriodStepsProps) {
  return {
    words: NAV_WORDS[period],
    atToday: isCurrentPeriod(period, date, today),
    prev: () => onStep(-1),
    next: () => onStep(1),
  };
}
