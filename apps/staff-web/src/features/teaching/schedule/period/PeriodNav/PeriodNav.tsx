import { Button, Icon } from '@ab/web-kit';
import { PeriodSwitch } from '@/features/teaching/schedule/period/PeriodSwitch';
import type { PeriodNavProps } from './PeriodNav.types';
import { usePeriodNav } from './use-period-nav';

/**
 * The period switch and the shown date on one row (they fit at 390 px), then the style switch
 * and previous, today and next; today is off while its period is shown.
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
        <Button type="button" variant="secondary" size="sm" onClick={n.prev}>
          <Icon name="chevron-right" />
          {n.words.prev}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={n.atToday}
          onClick={props.onToday}
        >
          {n.words.today}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={n.next}>
          {n.words.next}
          <Icon name="chevron-left" />
        </Button>
        <span className="text-xs text-ink-3">{props.note}</span>
      </div>
    </div>
  );
}
