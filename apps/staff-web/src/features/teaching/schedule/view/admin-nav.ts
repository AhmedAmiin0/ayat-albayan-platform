import type { ScheduleViewStore } from '@ab/client-core';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import { dayPatch, dayStylePatch, periodPatch, stepPatch, todayPatch } from './admin-view';
import type { AdminView } from './admin-view.types';

/**
 * The switch and step handlers: each choice goes to the URL and the browser keeps what is on
 * screen (period and both styles), so a plain visit opens it again. A step back to the current
 * period drops its anchor, so the shown period must be saved too or the saved one would win.
 */
export function adminNav(o: {
  view: AdminView;
  today: string;
  store: ScheduleViewStore;
  patch: (next: Partial<ScheduleSearch>) => void;
}) {
  const { view, today, store, patch } = o;
  const keep = (next: Partial<AdminView>) =>
    store.setState({
      period: view.period,
      dayStyle: view.dayStyle,
      weekStyle: view.weekStyle,
      ...next,
    });
  return {
    onPeriod: (to: AdminView['period']) => {
      keep({ period: to });
      patch(periodPatch(view, { to, today }));
    },
    onDayStyle: (dayStyle: AdminView['dayStyle']) => {
      keep({ dayStyle });
      patch(dayStylePatch(dayStyle));
    },
    onWeekStyle: (weekStyle: AdminView['weekStyle']) => {
      keep({ weekStyle });
      patch({ layout: weekStyle });
    },
    onStep: (by: number) => {
      keep({});
      patch(stepPatch(view, { by, today }));
    },
    onToday: () => {
      keep({});
      patch(todayPatch(view, today));
    },
    onDay: (date: string) => {
      keep({ period: 'day' });
      patch(dayPatch(view, { date, today }));
    },
  };
}
