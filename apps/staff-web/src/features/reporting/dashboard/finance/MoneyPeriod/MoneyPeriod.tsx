import { t } from '@ab/web-kit';
import { ExpensesByCategory } from '@/features/reporting/dashboard/finance/ExpensesByCategory';
import { MonthChart } from '@/features/reporting/dashboard/finance/MonthChart';
import { FinanceTotals } from '@/features/reporting/dashboard/finance/FinanceTotals';
import type { MoneyPeriodProps } from './MoneyPeriod.types';

/** The Money tab's period body: totals, money by month, then expenses by category. */
export function MoneyPeriod({ data }: MoneyPeriodProps) {
  return (
    <>
      <FinanceTotals finance={data.finance} />
      <MonthChart months={data.finance.by_month} currency={data.finance.currency} />
      <div className="grid grid-cols-1 gap-2">
        <h3 className="text-sm font-semibold text-ink-2">{t.dashboard.expensesByCategory}</h3>
        <ExpensesByCategory byCategory={data.finance.expenses_by_category} />
      </div>
    </>
  );
}
