import { dateRangeQuery, type DashboardSummary, WORK_TABS, type WorkTab } from '@ab/money';
import { addCalendarMonths, addDays, riyadhToday, weekStart } from '@ab/time';
import { dashboardTabSearch, type DashboardTab } from './dashboard-tab.schemas';

/** Local Riyadh days, inclusive (the summary's `range`). */
export type DayRange = DashboardSummary['range'];

/** /admin URL state; defaults (today, the last 6 months, the reports queue) stay out of the URL. */
export type DashboardSearch = { from?: string; to?: string; work?: WorkTab; tab?: DashboardTab };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const day = (v: unknown) => (typeof v === 'string' && DATE.test(v) && !Number.isNaN(Date.parse(v)) ? v : undefined);

/** Route `validateSearch`: a bad day or tab is dropped. */
export function parseDashboardSearch(s: Record<string, unknown>): DashboardSearch {
  const out: DashboardSearch = {
    from: day(s['from']),
    to: day(s['to']),
    work: WORK_TABS.find((w) => w === s['work']),
    ...dashboardTabSearch.parse(s),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined));
}

// academy day (docs/34 b): the API reads ?from&to as Riyadh days (docs/11 §3).
/** Today in Riyadh, "YYYY-MM-DD" (ranges are Riyadh days, docs/11 §3); shared with the mobile calendar. */
export { riyadhToday };

/** Default period: the 1st of the month five months back → today (six bars in «by month»). */
export function defaultPeriod(today: string): DayRange {
  return { from: addCalendarMonths(today, -5), to: today };
}

export function periodOf(search: DashboardSearch, today: string): DayRange {
  const d = defaultPeriod(today);
  return { from: search.from ?? d.from, to: search.to ?? d.to };
}

/** The Riyadh week (Saturday → Friday) holding today, like /admin/schedule. */
export function thisWeek(today: string): DayRange {
  const from = weekStart(today);
  return { from, to: addDays(from, 6) };
}

/** null, or the ar.json dashboard.error key for a range the API would refuse. */
export function rangeError(r: DayRange): 'invalid_range' | 'range_too_large' | null {
  const parsed = dateRangeQuery.safeParse(r);
  if (parsed.success) return null;
  return parsed.error.issues.some((i) => i.message === 'range_too_large') ? 'range_too_large' : 'invalid_range';
}

/** "2026-10-02" → "2026-09": payouts are approved for the month that just ended. */
export function previousMonth(today: string): string {
  return addCalendarMonths(today, -1).slice(0, 7);
}
