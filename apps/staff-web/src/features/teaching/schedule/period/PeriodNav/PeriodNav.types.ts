import type { SchedulePeriod } from '@ab/schedule';
import type { ReactNode } from 'react';

export interface PeriodNavProps {
  period: SchedulePeriod;
  /** The shown day; a week is titled from its Saturday. */
  date: string;
  /** Today, in the zone the periods are counted in. */
  today: string;
  /** Whose clock the times read in, e.g. the viewer's own. */
  note: string;
  onPeriod: (period: SchedulePeriod) => void;
  onStep: (by: number) => void;
  onToday: () => void;
  /** The style switch of the period, beside the steps. */
  children?: ReactNode;
}
