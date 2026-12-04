import type { FinanceTab } from './finance-search.schemas';

export interface FinanceSummaryPageProps {
  /** The reported year, `YYYY`. */
  year: string;
  onYear: (year: string) => void;
  tab: FinanceTab;
  onTab: (tab: FinanceTab) => void;
}
