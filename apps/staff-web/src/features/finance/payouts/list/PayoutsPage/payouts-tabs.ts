import { t, type TabOption } from '@ab/web-kit';
import type { PayoutsTab } from './payouts-tab.schemas';

export const PAYOUTS_TABS_ID = 'payouts';

export const payoutsTabs = (): TabOption<PayoutsTab>[] => [
  { value: 'month', label: t.payouts.tabs.month },
  { value: 'dues', label: t.payouts.tabs.dues },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const payoutsTabSearchOf = (tab: PayoutsTab) => ({
  tab: tab === 'month' ? undefined : tab,
});
