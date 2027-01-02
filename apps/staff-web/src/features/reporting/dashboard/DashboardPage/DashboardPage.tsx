import { Cartouche, FormAlert, PageHead, TabPanel, Tabs, t } from '@ab/web-kit';
import { LeaveLessonsLine } from '@/features/people/teachers';
import { QuickActions } from '@/features/reporting/dashboard/work/QuickActions';
import { DashboardPanel } from './DashboardPanel';
import type { DashboardPageProps } from './DashboardPage.types';
import { DASHBOARD_TABS_ID } from './dashboard-tabs';
import { useDashboardPage } from './use-dashboard-page';

/**
 * /admin (R-RPT-01/02/03): quick actions, then one section per tab (docs/66 §1): today, the work
 * queue, this week, money and leads. Every number comes from the API.
 */
export function DashboardPage(props: DashboardPageProps) {
  const v = useDashboardPage(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.admin.dashboardTitle}</Cartouche>
        <QuickActions />
      </PageHead>
      <LeaveLessonsLine />
      {v.failed && <FormAlert>{t.dashboard.loadFailed}</FormAlert>}
      <Tabs
        label={t.dashboard.pageTabs.label}
        tabs={v.tabs}
        value={v.tab}
        onChange={v.onTab}
        idPrefix={DASHBOARD_TABS_ID}
      />
      <TabPanel idPrefix={DASHBOARD_TABS_ID} value={v.tab}>
        <DashboardPanel tab={v.tab} view={v.panel} />
      </TabPanel>
    </>
  );
}
