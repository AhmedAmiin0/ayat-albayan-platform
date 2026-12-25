import { t, type TabOption } from '@ab/web-kit';
import { FINANCE_TABS, type FinanceTab } from './finance-search.schemas';

export const FINANCE_TABS_ID = 'finance';

const allowed = (tab: FinanceTab, canExport: boolean): boolean => canExport || tab !== 'exports';

export const financeTabs = (canExport: boolean): TabOption<FinanceTab>[] =>
  FINANCE_TABS.filter((tab) => allowed(tab, canExport)).map((value) => ({
    value,
    label: t.finance.tabs[value],
  }));

/** An address kept from before may still ask for a tab this person does not have. */
export const shownTab = (tab: FinanceTab, canExport: boolean): FinanceTab =>
  allowed(tab, canExport) ? tab : 'month';

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const financeTabSearchOf = (tab: FinanceTab) => ({
  tab: tab === 'month' ? undefined : tab,
});
