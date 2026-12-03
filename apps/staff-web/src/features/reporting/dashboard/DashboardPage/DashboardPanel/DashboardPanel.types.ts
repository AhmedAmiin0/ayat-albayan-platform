import type { QueryRead } from '@ab/client-core';
import type { LessonView } from '@ab/schedule';
import type { DashboardResponse, DashboardWork, WorkTab } from '@ab/money';
import type { DayRange } from '@/features/reporting/dashboard/search';
import type { PeriodSectionProps } from '@/features/reporting/dashboard/PeriodSection';
import type { DashboardTab } from '@/features/reporting/dashboard/dashboard-tab.schemas';
import type { todayCounts } from '@/features/reporting/dashboard/today/today';

export interface DashboardPanelView {
  today: ReturnType<typeof todayCounts>;
  lessons: QueryRead<LessonView[]>;
  week: DayRange;
  weekQ: QueryRead<DashboardResponse>;
  work: WorkTab;
  workQ: QueryRead<DashboardWork>;
  period: Omit<PeriodSectionProps, 'body'>;
}

export interface DashboardPanelProps {
  tab: DashboardTab;
  view: DashboardPanelView;
}
