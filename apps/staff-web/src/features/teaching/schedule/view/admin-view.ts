import type { DayStyle, SavedScheduleView } from '@ab/client-core';
import { isCurrentPeriod, stepPeriod, type SchedulePeriod } from '@ab/schedule';
import { weekStart } from '@ab/time';
import { urlPeriod, type ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import type { AdminView } from './admin-view.types';

const STYLE_OF_VIEW: Readonly<Record<NonNullable<ScheduleSearch['view']>, DayStyle>> = {
  day: 'detailed',
  compact: 'compact',
};
const VIEW_OF_STYLE: Readonly<Record<DayStyle, NonNullable<ScheduleSearch['view']>>> = {
  detailed: 'day',
  compact: 'compact',
};

const DATE_OF: Readonly<Record<SchedulePeriod, (s: ScheduleSearch) => string | undefined>> = {
  day: (s) => s.day,
  week: (s) => s.week,
  month: (s) => (s.month ? `${s.month}-01` : undefined),
};

/** What the screen shows: the URL first, then the browser's last choice; no anchor = today. */
export function resolveView(
  s: ScheduleSearch,
  o: { saved: SavedScheduleView; today: string },
): AdminView {
  const period = urlPeriod(s) ?? o.saved.period;
  return {
    period,
    dayStyle: s.view ? STYLE_OF_VIEW[s.view] : o.saved.dayStyle,
    weekStyle: s.layout ?? o.saved.weekStyle,
    date: DATE_OF[period](s) ?? o.today,
  };
}

const NO_ANCHOR = { day: undefined, week: undefined, month: undefined };

const ANCHOR: Readonly<Record<SchedulePeriod, (v: AdminView) => Partial<ScheduleSearch>>> = {
  day: (v) => ({ view: VIEW_OF_STYLE[v.dayStyle], day: v.date }),
  week: (v) => ({ week: weekStart(v.date) }),
  month: (v) => ({ month: v.date.slice(0, 7) }),
};

/** The URL keys of `view` moved to `date`. */
function anchorPatch(view: AdminView, date: string): Partial<ScheduleSearch> {
  return { ...NO_ANCHOR, ...ANCHOR[view.period]({ ...view, date }) };
}

const withoutCurrent = (patch: Partial<ScheduleSearch>, current: boolean) =>
  current ? { ...patch, day: undefined, week: undefined, month: undefined } : patch;

function moveTo(view: AdminView, o: { date: string; today: string }): Partial<ScheduleSearch> {
  const current = isCurrentPeriod(view.period, o.date, o.today);
  return withoutCurrent(anchorPatch(view, o.date), current);
}

/** One period earlier or later. */
export const stepPatch = (view: AdminView, o: { by: number; today: string }) =>
  moveTo(view, { date: stepPeriod(view.period, view.date, o.by), today: o.today });

/** Back to the period holding today. */
export const todayPatch = (view: AdminView, today: string) => moveTo(view, { date: today, today });

const RESET = { period: undefined, view: undefined, tab: undefined, layout: undefined };

function switchTo(view: AdminView, o: { to: SchedulePeriod; date: string; today: string }) {
  return { ...RESET, ...moveTo({ ...view, period: o.to }, { date: o.date, today: o.today }) };
}

/** Another period on the same date (today while the shown period holds it). */
export function periodPatch(view: AdminView, o: { to: SchedulePeriod; today: string }) {
  const date = isCurrentPeriod(view.period, view.date, o.today) ? o.today : view.date;
  return switchTo(view, { to: o.to, date, today: o.today });
}

/** The detailed board or the compact list; the compact tab goes with it. */
export const dayStylePatch = (style: DayStyle): Partial<ScheduleSearch> => ({
  view: VIEW_OF_STYLE[style],
  tab: undefined,
});

/** One day opened from the week or the month. */
export const dayPatch = (view: AdminView, o: { date: string; today: string }) =>
  switchTo(view, { to: 'day', date: o.date, today: o.today });
