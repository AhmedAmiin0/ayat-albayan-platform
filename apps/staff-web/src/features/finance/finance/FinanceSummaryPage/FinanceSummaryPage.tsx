import { Cartouche, Field, PageHead, QueryState, Select, TabPanel, Tabs, t } from '@ab/web-kit';
import { ExpensesByCategory, FinanceByMonth, FinanceTotals } from '@/features/reporting/dashboard';
import { ExportsPanel } from '@/features/reporting/exports';
import { MoneyKpis } from '@/features/finance/finance/MoneyKpis';
import type { FinanceSummaryPageProps } from './FinanceSummaryPage.types';
import { FINANCE_TABS_ID, financeTabs } from './finance-tabs';
import { useFinanceSummaryPage } from './use-finance-summary-page';

/**
 * Revenue minus teacher cost minus expenses, in the reporting currency. The tiles are all-time
 * balances, so the year picker sits with the tabs it changes (docs/66 UX-R2-37).
 */
export function FinanceSummaryPage({ year, onYear, tab, onTab }: FinanceSummaryPageProps) {
  const v = useFinanceSummaryPage({ year });
  return (
    <>
      <PageHead>
        <Cartouche>{t.finance.summaryTitle}</Cartouche>
      </PageHead>
      <MoneyKpis />
      <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-2">
        <Field label={t.finance.year}>
          {(p) => (
            <Select {...p} className="w-auto" value={year} onChange={(e) => onYear(e.target.value)}>
              {v.years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Tabs
          label={t.finance.tabs.label}
          tabs={financeTabs()}
          value={tab}
          onChange={onTab}
          idPrefix={FINANCE_TABS_ID}
        />
      </div>
      <TabPanel idPrefix={FINANCE_TABS_ID} value={tab}>
        {tab === 'exports' && <ExportsPanel period={v.period} month={v.month} />}
        {tab !== 'exports' && (
          <QueryState query={v.summary} rows={4}>
            {(data) =>
              tab === 'month' ? (
                <div className="grid gap-8">
                  <FinanceTotals finance={data.finance} />
                  <FinanceByMonth months={data.finance.by_month} currency={data.finance.currency} />
                </div>
              ) : (
                <ExpensesByCategory byCategory={data.finance.expenses_by_category} />
              )
            }
          </QueryState>
        )}
      </TabPanel>
    </>
  );
}
