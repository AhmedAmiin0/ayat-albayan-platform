import { PeriodSteps } from '@/features/teaching/schedule/period/PeriodSteps';
import { PeriodSwitch } from '@/features/teaching/schedule/period/PeriodSwitch';
import type { PeriodNavProps } from './PeriodNav.types';
import { periodNav } from './period-nav.helpers';

/**
 * The period switch and the shown date, then the style switch and previous, today and next: one
 * row where the page is wide enough, two at 390 px.
 */
export function PeriodNav(props: PeriodNavProps) {
  const n = periodNav(props);
  return (
    <div className="grid gap-2 lg:flex lg:flex-wrap lg:items-center">
      <div className="flex items-center gap-2 lg:me-2">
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
