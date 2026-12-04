import type { ReactNode } from 'react';
import { t } from '@ab/web-kit';
import { MoneyKpis } from '@/features/finance/finance';
import { MoneyPeriod } from '@/features/reporting/dashboard/finance/MoneyPeriod';
import { KpiStrip } from '@/features/reporting/dashboard/funnel/KpiStrip';
import { LeadsPeriod } from '@/features/reporting/dashboard/funnel/LeadsPeriod';
import { PeriodSection } from '@/features/reporting/dashboard/PeriodSection';
import { TodayKpis } from '@/features/reporting/dashboard/today/TodayKpis';
import { TodayLessons } from '@/features/reporting/dashboard/today/TodayLessons';
import { WeekSection } from '@/features/reporting/dashboard/today/WeekSection';
import { WorkPanel } from '@/features/reporting/dashboard/work/WorkPanel';
import type { DashboardTab } from '@/features/reporting/dashboard/dashboard-tab.schemas';
import type { DashboardPanelView } from './DashboardPanel.types';

/** Each tab's section of /admin, picked by the open tab. */
export const DASHBOARD_PANELS: Record<DashboardTab, (v: DashboardPanelView) => ReactNode> = {
  today: (v) => (
    <>
      <TodayKpis
        today={v.today}
        needsConfirmation={v.weekQ.data?.needs_confirmation}
        unpaid={v.weekQ.data?.unpaid_subscriptions}
        week={v.week.from}
      />
      <TodayLessons query={v.lessons} />
    </>
  ),
  work: (v) => (
    <section aria-label={t.dashboard.home.work} className="grid grid-cols-1 content-start gap-4">
      <KpiStrip summary={v.weekQ.data} work={v.work} />
      <WorkPanel tab={v.work} query={v.workQ} />
    </section>
  ),
  week: (v) => <WeekSection week={v.week} query={v.weekQ} />,
  money: (v) => (
    <>
      <MoneyKpis />
      <PeriodSection {...v.period} body={(data) => <MoneyPeriod data={data} />} />
    </>
  ),
  leads: (v) => <PeriodSection {...v.period} body={(data) => <LeadsPeriod data={data} />} />,
};
