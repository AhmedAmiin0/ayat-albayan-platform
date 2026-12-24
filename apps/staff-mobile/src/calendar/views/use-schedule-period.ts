import { useScheduleView, type ScheduleViewStore } from '@ab/client-core';
import type { SchedulePeriod } from '@ab/schedule';
import { useFollowingDay } from '@/core/lib/time/use-following-day';

/**
 * The remembered period and the picked day: changing the period keeps the day, so the week or
 * month shown is the one around it; the day follows the clock until one is picked.
 */
export function useSchedulePeriod(
  store: ScheduleViewStore,
  o: { today: string; initial?: string },
) {
  const period = useScheduleView(store, 'period');
  const [date, setDate] = useFollowingDay(o.today, o.initial);
  return {
    period,
    setPeriod: (next: SchedulePeriod) => store.getState().setPeriod(next),
    date,
    setDate,
    today: o.today,
  };
}
