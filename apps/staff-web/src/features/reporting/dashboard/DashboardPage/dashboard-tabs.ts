import { t, type TabOption } from '@ab/web-kit';
import type { DashboardTab } from '@/features/reporting/dashboard/dashboard-tab.schemas';

export const DASHBOARD_TABS_ID = 'dashboard';

export const dashboardTabs = (): TabOption<DashboardTab>[] =>
  (['today', 'work', 'week', 'money', 'leads'] as const).map((value) => ({
    value,
    label: t.dashboard.pageTabs[value],
  }));

/** The route's tab: the default (today) leaves `?tab=` out. */
export const tabOfSearch = (tab: DashboardTab) => (tab === 'today' ? undefined : tab);
