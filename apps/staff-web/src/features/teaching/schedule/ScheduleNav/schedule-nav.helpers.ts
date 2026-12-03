import { weekStart } from '@ab/time';
import { NAV_BY_VIEW } from './nav-view';
import type { ScheduleNavProps } from './ScheduleNav.types';
import type { ScheduleView as View } from '@ab/client-core';

/** What the bar shows and the searches its buttons send. */
export function navModel({ search, today, onSearch }: ScheduleNavProps) {
  const thisWeek = weekStart(today);
  const view: View = search.view ?? 'week';
  const dates = { today, thisWeek, day: search.day ?? today, week: search.week ?? thisWeek };
  const nav = NAV_BY_VIEW[view];
  return {
    view,
    nav,
    atToday: nav.atToday(dates),
    label: nav.label(dates),
    step: (n: number) => onSearch(nav.step(dates, n)),
    show: (next: View) => onSearch(NAV_BY_VIEW[next].open(dates)),
    toToday: () => onSearch({ day: undefined, week: undefined }),
  };
}
