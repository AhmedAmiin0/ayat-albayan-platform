import { t, type TabOption } from '@ab/web-kit';
import type { FinanceTab } from './finance-search.schemas';

export const FINANCE_TABS_ID = 'finance';

export const financeTabs = (): TabOption<FinanceTab>[] => [
  { value: 'month', label: t.finance.tabs.month },
  { value: 'category', label: t.finance.tabs.category },
  { value: 'exports', label: t.finance.tabs.exports },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const financeTabSearchOf = (tab: FinanceTab) => ({
  tab: tab === 'month' ? undefined : tab,
});
