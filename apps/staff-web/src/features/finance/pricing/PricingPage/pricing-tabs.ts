import { t, type TabOption } from '@ab/web-kit';
import type { PricingTab } from './pricing-tab.schemas';

export const PRICING_TABS_ID = 'pricing';

export const pricingTabs = (): TabOption<PricingTab>[] => [
  { value: 'calculator', label: t.pricing.tabs.calculator },
  { value: 'prices', label: t.pricing.tabs.prices },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const pricingTabSearchOf = (tab: PricingTab) => ({
  tab: tab === 'calculator' ? undefined : tab,
});
