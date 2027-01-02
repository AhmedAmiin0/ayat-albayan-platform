import { useQuery } from '@tanstack/react-query';
import { previousMonth, riyadhToday, summaryQuery } from '@/features/reporting/dashboard';
import { yearRange } from '@/features/finance/finance/api';
import { usePermissions } from '@/features/people/auth';
import type { FinanceTab } from './finance-search.schemas';
import { financeTabs, shownTab } from './finance-tabs';

export function useFinanceSummaryPage({ year, tab }: { year: string; tab: FinanceTab }) {
  const canExport = usePermissions().can('exports.read');
  // Academy day (docs/34 b): the year's ?from&to are Riyadh days.
  const today = riyadhToday();
  const period = yearRange(year, today);
  return {
    summary: useQuery(summaryQuery(period)),
    period,
    tab: shownTab(tab, canExport),
    tabs: financeTabs(canExport),
    month: previousMonth(today),
    years: Array.from({ length: 4 }, (_, i) => String(Number(today.slice(0, 4)) - i)),
  };
}
