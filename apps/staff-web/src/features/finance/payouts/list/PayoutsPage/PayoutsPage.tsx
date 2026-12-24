import { Cartouche, PageHead, TabPanel, Tabs, t } from '@ab/web-kit';
import { TeacherDuesSummary } from '@/features/finance/payouts/list/TeacherDuesSummary';
import { PayoutsMonth } from './PayoutsMonth';
import type { PayoutsPageProps } from './PayoutsPage.types';
import { PAYOUTS_TABS_ID, payoutsTabs } from './payouts-tabs';

/**
 * /admin/payouts (R-PAY-02, R-TCH-04, E3): a month's statements (generate, approve, pay, correct,
 * CSV) and what every teacher is owed to date, one list per tab (docs/66 §1).
 */
export function PayoutsPage({ month, onMonth, tab, onTab }: PayoutsPageProps) {
  return (
    <>
      <PageHead>
        <Cartouche>{t.payouts.title}</Cartouche>
      </PageHead>
      <Tabs
        label={t.payouts.tabs.label}
        tabs={payoutsTabs()}
        value={tab}
        onChange={onTab}
        idPrefix={PAYOUTS_TABS_ID}
      />
      <TabPanel idPrefix={PAYOUTS_TABS_ID} value={tab}>
        {/* Keyed by month: a generate's alert and error belong to the month they came from. */}
        {tab === 'month' && <PayoutsMonth key={month} month={month} onMonth={onMonth} />}
        {tab === 'dues' && <TeacherDuesSummary />}
      </TabPanel>
    </>
  );
}
