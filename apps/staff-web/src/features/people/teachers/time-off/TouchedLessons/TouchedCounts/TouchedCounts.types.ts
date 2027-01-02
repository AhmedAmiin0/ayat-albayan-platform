import type { TouchedLessons } from '@ab/shared';
import type { DaysAct } from '@/features/people/teachers/time-off/TouchedLessons/TouchedLessons.types';

export interface TouchedCountsProps {
  touched: TouchedLessons;
  act: DaysAct;
  tz?: string | undefined;
}
