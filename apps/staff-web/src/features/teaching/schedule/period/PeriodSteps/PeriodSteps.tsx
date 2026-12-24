import { Button, Icon } from '@ab/web-kit';
import type { PeriodStepsProps } from './PeriodSteps.types';
import { usePeriodSteps } from './use-period-steps';

/** Previous, back to the period holding today (off while it is shown), next. */
export function PeriodSteps(props: PeriodStepsProps) {
  const s = usePeriodSteps(props);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="secondary" size="sm" onClick={s.prev}>
        <Icon name="chevron-right" />
        {s.words.prev}
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={s.atToday}
        onClick={props.onToday}
      >
        {s.words.today}
      </Button>
      <Button type="button" variant="secondary" size="sm" onClick={s.next}>
        {s.words.next}
        <Icon name="chevron-left" />
      </Button>
      {props.title && (
        <span className="ms-1 text-sm font-semibold tabular-nums">{props.title}</span>
      )}
      {props.note && <span className="text-xs text-ink-3">{props.note}</span>}
    </div>
  );
}
