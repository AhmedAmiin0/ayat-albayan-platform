import { Button, Icon } from '@ab/web-kit';
import type { PeriodStepsProps } from './PeriodSteps.types';
import { periodSteps } from './period-steps.helpers';

/** Previous, back to the period holding today (off while it is shown), next; arrows on a phone. */
export function PeriodSteps(props: PeriodStepsProps) {
  const s = periodSteps(props);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="secondary" size="sm" onClick={s.prev}>
        <Icon name="chevron-right" />
        <span className="max-sm:sr-only">{s.words.prev}</span>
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
        <span className="max-sm:sr-only">{s.words.next}</span>
        <Icon name="chevron-left" />
      </Button>
      {props.title && (
        <span className="ms-1 text-sm font-semibold tabular-nums">{props.title}</span>
      )}
      {props.note && <span className="text-xs text-ink-3">{props.note}</span>}
    </div>
  );
}
