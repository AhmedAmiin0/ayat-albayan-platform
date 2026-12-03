import type { ReactNode } from 'react';
import { t } from '@ab/web-kit';
import { MoneyKpis } from '@/features/finance/finance/MoneyKpis';
import { MoneyPeriod } from '@/features/reporting/dashboard/finance/MoneyPeriod';
import { KpiStrip } from '@/features/reporting/dashboard/funnel/KpiStrip';
import { LeadsPeriod } from '@/features/reporting/dashboard/funnel/LeadsPeriod';
import { PeriodSection } from '@/features/reporting/dashboard/PeriodSection';
import { TodayKpis } from '@/features/reporting/dashboard/today/TodayKpis';
import { TodayLessons } from '@/features/reporting/dashboard/today/TodayLessons';
import { WeekSection } from '@/features/reporting/dashboard/today/WeekSection';
import { WorkPanel } from '@/features/reporting/dashboard/work/WorkPanel';
import type { DashboardTab } from '@/features/reporting/dashboard/dashboard-tab.schemas';
import type { DashboardPanelProps, DashboardPanelView } from './DashboardPanel.types';

const period = (v: DashboardPanelView, body: typeof MoneyPeriod) => (
  <PeriodSection
    period={v.period}
    onPeriod={v.onPeriod}
    data={v.periodData}
    stale={v.stale}
    body={(data) => body({ data })}
  />
);

const PANELS: Record<DashboardTab, (v: DashboardPanelView) => ReactNode> = {
  today: (v) => (
    <>
      <TodayKpis
        today={v.today}
        needsConfirmation={v.weekData?.needs_confirmation}
        unpaid={v.weekData?.unpaid_subscriptions}
        week={v.week.from}
      />
      <TodayLessons lessons={v.lessons} />
    </>
  ),
  work: (v) => (
    <section aria-label={t.dashboard.home.work} className="grid grid-cols-1 content-start gap-4">
      <KpiStrip summary={v.weekData} work={v.work} />
      <WorkPanel tab={v.work} work={v.workData} />
    </section>
  ),
  week: (v) => <WeekSection week={v.week} data={v.weekData} />,
  money: (v) => (
    <>
      <MoneyKpis />
      {period(v, MoneyPeriod)}
    </>
  ),
  leads: (v) => period(v, LeadsPeriod),
};

/** The open tab's section of /admin: one list or chart group at a time (docs/66 UX-R2-5). */
export function DashboardPanel({ tab, view }: DashboardPanelProps) {
  return <div className="grid grid-cols-1 gap-8">{PANELS[tab](view)}</div>;
}
