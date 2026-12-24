import type { TimedItem } from '@ab/schedule';
import { cn } from '@ab/web-kit/lib/utils';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { EntryButton } from '@ab/web-kit/schedule/calendar/EntryButton';
import { blockBox, hourMarks, minuteTop } from '@ab/web-kit/schedule/calendar/week-geometry';
import { GroupButton } from '@ab/web-kit/schedule/calendar/CalendarWeek/GroupButton';
import { blockShape, spanLabel } from './day-column.helpers';
import type { DayColumnProps } from './DayColumn.types';

/** One day: its hour lines, its blocks at their time and column, and the line for now. */
export function DayColumn<L extends TimedItem>(props: DayColumnProps<L>) {
  const { day, view, entry } = props;
  const hours = view.hours;
  const now = view.now?.date === day.date ? view.now.minute : null;
  const today = view.now?.date === day.date;
  return (
    <div className="relative min-w-0 border-s border-rule">
      {hourMarks(hours).map((hour) => (
        <div
          key={hour}
          aria-hidden="true"
          className={cn('h-22 border-t border-rule', today && 'bg-gold-wash/40')}
        />
      ))}
      {day.blocks.map((block) =>
        block.kind === 'lesson' ? (
          <EntryButton
            key={block.key}
            shape={blockShape(block.columns)}
            entry={entry(block.span.item)}
            label={spanLabel(block.span, { entry: entry(block.span.item), date: day.date })}
            style={blockBox(block, hours)}
            onPress={() => props.onLesson(block.span.item)}
          />
        ) : (
          <GroupButton
            key={block.key}
            block={block}
            date={day.date}
            style={blockBox(block, hours)}
            onPress={() => props.onGroup({ date: day.date, block })}
          />
        ),
      )}
      {now !== null && (
        <div
          role="img"
          aria-label={t.scheduleViews.now}
          className="pointer-events-none absolute inset-x-0 z-20 h-0.5 bg-gold"
          style={{ top: `${minuteTop(now, hours)}%` }}
        />
      )}
    </div>
  );
}
