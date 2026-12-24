import { cn } from '@ab/web-kit/lib/utils';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { blockLabel, fillSlots } from '@ab/web-kit/schedule/calendar/calendar-text';
import { EntryButton } from '@ab/web-kit/schedule/calendar/EntryButton';
import { DayButton } from './DayButton';
import { QUIET } from './month-cell.helpers';
import type { MonthCellProps } from './MonthCell.types';

/** One day: its number (opens the day), its first lessons, then «+n» for the rest. */
export function MonthCell<L extends { id: string }>(props: MonthCellProps<L>) {
  const { cell, entry } = props;
  const more = fillSlots(t.scheduleViews.more, { n: String(cell.more) });
  return (
    <div
      className={cn(
        'grid min-w-0 content-start gap-0.5 bg-page p-0.5 sm:min-h-32',
        !cell.inMonth && 'bg-sunk text-ink-3',
        cell.today && 'ring-2 ring-gold ring-inset',
      )}
    >
      <DayButton cell={cell} onDay={props.onDay} />
      {cell.lines.map((item) => (
        <div key={item.id} className="min-w-0 max-sm:hidden">
          <EntryButton
            shape="line"
            entry={entry(item)}
            label={blockLabel(entry(item), cell.date)}
            onPress={() => props.onLesson(item, cell.date)}
          />
        </div>
      ))}
      {cell.more > 0 && (
        <button
          type="button"
          aria-label={fillSlots(t.scheduleViews.moreLabel, { n: String(cell.more) })}
          onClick={() => props.onDay(cell.date)}
          className={cn(
            QUIET,
            'min-h-11 text-2xs font-semibold text-lapis max-sm:hidden sm:min-h-8',
          )}
        >
          {more}
        </button>
      )}
    </div>
  );
}
