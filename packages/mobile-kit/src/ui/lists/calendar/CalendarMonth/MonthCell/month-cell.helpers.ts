import type { ScheduleMonthDay } from '@ab/client-core';
import { counted } from '@ab/core';
import { t } from '../../../../../lib/i18n/i18n';
import type { CalendarDayText, CalendarItemText } from '../../calendar.types';

const fill = (text: string, n: number) => text.replace('{n}', String(n));

/** The day, how many lessons, each shown lesson in full and how many more. */
export function cellLabel<L>(
  cell: ScheduleMonthDay<L>,
  o: { day: CalendarDayText; text: CalendarItemText<L> },
): string {
  const more = cell.more > 0 ? [counted(t.scheduleViews.moreCounted, cell.more)] : [];
  return [
    o.day.spoken,
    fill(t.scheduleViews.lessonsCount, cell.total),
    ...cell.lines.map(o.text.spoken),
    ...more,
  ].join(t.common.listSeparator);
}

export const moreText = (n: number): string => fill(t.scheduleViews.more, n);
