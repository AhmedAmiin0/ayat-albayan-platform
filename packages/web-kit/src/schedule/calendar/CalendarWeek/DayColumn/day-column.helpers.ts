import type { DaySpan } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { blockLabel, joinParts } from '@ab/web-kit/schedule/calendar/calendar-text';
import type { CalendarEntry } from '@ab/web-kit/schedule/calendar/calendar.types';
import type { EntryShape } from '@ab/web-kit/schedule/calendar/EntryButton';

/** A lesson across midnight says on each day that it began before or goes on after. */
export function spanLabel<L>(span: DaySpan<L>, o: { entry: CalendarEntry; date: string }): string {
  const parts = [
    blockLabel(o.entry, o.date),
    ...(span.before ? [t.scheduleViews.fromPrevDay] : []),
    ...(span.after ? [t.scheduleViews.toNextDay] : []),
  ];
  return joinParts(parts);
}

/** A block sharing its time with others is too narrow for the time and students on one line. */
export const blockShape = (columns: number): EntryShape => (columns > 1 ? 'stacked' : 'block');
