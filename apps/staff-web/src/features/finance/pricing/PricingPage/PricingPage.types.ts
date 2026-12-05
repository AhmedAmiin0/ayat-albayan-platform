import type { PricingTab } from './pricing-tab.schemas';

export interface PricingPageProps {
  tab: PricingTab;
  onTab: (tab: PricingTab) => void;
}
