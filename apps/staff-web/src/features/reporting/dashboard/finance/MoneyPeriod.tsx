import { t } from '@ab/web-kit';
import type { DashboardResponse } from '@ab/money';
import { ExpensesByCategory } from './ExpensesByCategory';
import { FinanceByMonth } from './FinanceByMonth';
import { FinanceTotals } from './FinanceTotals';

const sub = 'text-sm font-semibold text-ink-2';

/** The Money tab's period body: totals, money by month, then expenses by category. */
export function MoneyPeriod({ data }: { data: DashboardResponse }) {
  return (
    <>
      <FinanceTotals finance={data.finance} />
      <div className="grid grid-cols-1 gap-2">
        <h3 className={sub}>{t.dashboard.byMonth}</h3>
        <FinanceByMonth months={data.finance.by_month} currency={data.finance.currency} />
      </div>
      <div className="grid grid-cols-1 gap-2">
        <h3 className={sub}>{t.dashboard.expensesByCategory}</h3>
        <ExpensesByCategory byCategory={data.finance.expenses_by_category} />
      </div>
    </>
  );
}
