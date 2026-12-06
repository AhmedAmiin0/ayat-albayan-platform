import { Button, Icon, t } from '@ab/web-kit';
import type { DaySwitcherProps } from './DaySwitcher.types';

/** Previous / today / next and the day itself: one compact row. */
export function DaySwitcher({ offset, onOffset, day }: DaySwitcherProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        aria-label={t.schedule.prevDay}
        onClick={() => onOffset(offset - 1)}
      >
        <Icon name="chevron-right" />
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() => onOffset(0)}
        disabled={offset === 0}
      >
        {t.schedule.today}
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        aria-label={t.schedule.nextDay}
        onClick={() => onOffset(offset + 1)}
      >
        <Icon name="chevron-left" />
      </Button>
      <h2 className="ms-1 text-lg font-bold">{day}</h2>
    </div>
  );
}
