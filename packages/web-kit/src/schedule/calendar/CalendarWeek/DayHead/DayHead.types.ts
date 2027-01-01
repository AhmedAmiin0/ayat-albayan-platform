import type { WeekGridView } from '@ab/client-core';

export interface DayHeadProps {
  day: { date: string; count: number };
  now: WeekGridView<unknown>['now'];
  onDay: (date: string) => void;
}
