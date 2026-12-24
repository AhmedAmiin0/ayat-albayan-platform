import type { SchedulePeriod } from '@ab/schedule';

export interface PeriodSwitchProps {
  value: SchedulePeriod;
  onChange: (period: SchedulePeriod) => void;
  className?: string | undefined;
}
