import type { ScheduleViewStore } from '@ab/client-core';
import { isCurrentPeriod, stepPeriod, type SchedulePeriod } from '@ab/schedule';
import { ACADEMY_TZ, zonedPartsIn } from '@ab/time';
import type { SalesScheduleSearch } from '@/features/sales/sales/schedule/schedule-search.schemas';

/** The day view pages by Riyadh days (docs/34 §4); the week and month by the viewer's days. */
export const salesToday = (period: SchedulePeriod, o: { now: Date; tz: string }): string =>
  zonedPartsIn(o.now, period === 'day' ? ACADEMY_TZ : o.tz).date;

/** The period's day in the URL; the one holding today stays out of it. */
const dateOf = (period: SchedulePeriod, o: { date: string; today: string }) =>
  isCurrentPeriod(period, o.date, o.today) ? undefined : o.date;

/**
 * The switch and step handlers; the browser keeps the period for a plain visit. A tapped day is
 * always written out: the day view counts Riyadh days, so the viewer's today may be another day.
 */
export function salesNav(o: {
  period: SchedulePeriod;
  date: string;
  today: string;
  store: ScheduleViewStore;
  patch: (next: SalesScheduleSearch) => void;
}) {
  const { period, date, today, store, patch } = o;
  const go = (to: SchedulePeriod, day: string | undefined) => {
    store.getState().setPeriod(to);
    patch({ period: undefined, tab: undefined, date: day });
  };
  return {
    onPeriod: (to: SchedulePeriod) =>
      go(to, dateOf(to, { date: isCurrentPeriod(period, date, today) ? today : date, today })),
    onStep: (by: number) =>
      patch({ date: dateOf(period, { date: stepPeriod(period, date, by), today }) }),
    onToday: () => patch({ date: undefined }),
    onDay: (day: string) => go('day', day),
  };
}
