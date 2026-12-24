import type { SchedulePeriod } from '@ab/schedule';

export interface PeriodStepsProps {
  period: SchedulePeriod;
  /** Any day of the shown period. */
  date: string;
  /** Today, in the zone the periods are counted in. */
  today: string;
  onStep: (by: number) => void;
  onToday: () => void;
  /** The shown period in words, after the steps; absent where the switch row shows it. */
  title?: string | undefined;
  /** Whose clock the times read in, e.g. the viewer's own. */
  note?: string | undefined;
}
