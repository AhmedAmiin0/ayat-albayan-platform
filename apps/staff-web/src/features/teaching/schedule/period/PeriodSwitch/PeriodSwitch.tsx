import { cn, SegmentedControl, t } from '@ab/web-kit';
import { PERIOD_OPTIONS } from '@/features/teaching/schedule/period/period-text';
import type { PeriodSwitchProps } from './PeriodSwitch.types';

/** Day, week or month (R-SCH-01); the date stays when the period changes. */
export function PeriodSwitch({ value, onChange, className }: PeriodSwitchProps) {
  return (
    <SegmentedControl
      label={t.schedule.periodLabel}
      options={PERIOD_OPTIONS}
      value={value}
      onChange={onChange}
      className={cn('shrink-0', className)}
    />
  );
}
