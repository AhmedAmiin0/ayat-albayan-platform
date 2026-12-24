import { PeriodSteps } from '@/features/teaching/schedule/period/PeriodSteps';
import { PeriodSwitch } from '@/features/teaching/schedule/period/PeriodSwitch';
import type { PeriodNavProps } from './PeriodNav.types';
import { usePeriodNav } from './use-period-nav';

/**
 * The period switch and the shown date on one row (they fit at 390 px), then the style switch
 * and previous, today and next.
 */
export function PeriodNav(props: PeriodNavProps) {
  const n = usePeriodNav(props);
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-2">
        <PeriodSwitch value={props.period} onChange={props.onPeriod} />
        <span
          aria-live="polite"
          className="min-w-0 flex-1 truncate text-sm font-semibold tabular-nums"
        >
          {n.title}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {props.children}
        <PeriodSteps
          period={props.period}
          date={props.date}
          today={props.today}
          note={props.note}
          onStep={props.onStep}
          onToday={props.onToday}
        />
      </div>
    </div>
  );
}
