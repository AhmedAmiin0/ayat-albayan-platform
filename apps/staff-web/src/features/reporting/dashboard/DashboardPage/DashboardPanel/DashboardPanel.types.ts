import type { LessonView } from '@ab/schedule';
import type { DashboardResponse, DashboardWork, WorkTab } from '@ab/money';
import type { DayRange } from '@/features/reporting/dashboard/search';
import type { DashboardTab } from '@/features/reporting/dashboard/dashboard-tab.schemas';
import type { todayCounts } from '@/features/reporting/dashboard/today/today';

export interface DashboardPanelView {
  today: ReturnType<typeof todayCounts>;
  lessons: LessonView[] | undefined;
  week: DayRange;
  weekData: DashboardResponse | undefined;
  work: WorkTab;
  workData: DashboardWork | undefined;
  period: DayRange;
  periodData: DashboardResponse | undefined;
  stale: boolean;
  onPeriod: (next: DayRange) => void;
}

export interface DashboardPanelProps {
  tab: DashboardTab;
  view: DashboardPanelView;
}
