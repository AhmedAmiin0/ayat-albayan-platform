import { useQuery } from '@tanstack/react-query';
import { adminDayQuery, dayAround, useJoinWindow, useNow } from '@ab/web-kit';
import { summaryQuery, workQuery } from '@/features/reporting/dashboard/api';
import {
  periodOf,
  riyadhToday,
  thisWeek,
  type DayRange,
} from '@/features/reporting/dashboard/search';
import { todayCounts } from '@/features/reporting/dashboard/today/today';
import type { DashboardTab } from '@/features/reporting/dashboard/dashboard-tab.schemas';
import type { DashboardPageProps } from './DashboardPage.types';
import { dashboardTabs, tabOfSearch } from './dashboard-tabs';

export function useDashboardPage({ search, onSearch }: DashboardPageProps) {
  const now = useNow();
  const win = useJoinWindow();
  // academy day (docs/34 b): the period's ?from&to are Riyadh days
  const today = riyadhToday();
  const week = thisWeek(today);
  const period = periodOf(search, today);
  const weekQ = useQuery(summaryQuery(week));
  const periodQ = useQuery(summaryQuery(period));
  const workQ = useQuery(workQuery);
  const dayQ = useQuery(adminDayQuery(dayAround(now, 0)));
  return {
    tab: search.tab ?? 'today',
    tabs: dashboardTabs(),
    onTab: (tab: DashboardTab) => onSearch({ ...search, tab: tabOfSearch(tab) }),
    failed: [weekQ, periodQ, workQ, dayQ].some((q) => q.isError),
    panel: {
      today: todayCounts(dayQ.data, now, win),
      lessons: dayQ.data,
      week,
      weekData: weekQ.data,
      work: search.work ?? 'reports',
      workData: workQ.data,
      period,
      periodData: periodQ.data,
      stale: periodQ.isPlaceholderData,
      onPeriod: (p: DayRange) => onSearch({ ...search, from: p.from, to: p.to }),
    },
  };
}
