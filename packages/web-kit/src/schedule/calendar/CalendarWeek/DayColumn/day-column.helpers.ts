import type { DaySpan } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { blockLabel, joinParts } from '@ab/web-kit/schedule/calendar/calendar-text';
import type { CalendarEntry } from '@ab/web-kit/schedule/calendar/calendar.types';

/** A lesson across midnight says on each day that it began before or goes on after. */
export function spanLabel<L>(span: DaySpan<L>, o: { entry: CalendarEntry; date: string }): string {
  const parts = [
    blockLabel(o.entry, o.date),
    ...(span.before ? [t.scheduleViews.fromPrevDay] : []),
    ...(span.after ? [t.scheduleViews.toNextDay] : []),
  ];
  return joinParts(parts);
}
