import { useQuery } from '@tanstack/react-query';
import { previousMonth, riyadhToday, summaryQuery } from '@/features/reporting/dashboard';
import { yearRange } from '@/features/finance/finance/api';

export function useFinanceSummaryPage({ year }: { year: string }) {
  // Academy day (docs/34 b): the year's ?from&to are Riyadh days.
  const today = riyadhToday();
  const period = yearRange(year, today);
  return {
    summary: useQuery(summaryQuery(period)),
    period,
    month: previousMonth(today),
    years: Array.from({ length: 4 }, (_, i) => String(Number(today.slice(0, 4)) - i)),
  };
}
