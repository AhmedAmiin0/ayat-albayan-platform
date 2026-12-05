import type { PayoutsTab } from './payouts-tab.schemas';

export interface PayoutsPageProps {
  month: string;
  onMonth: (month: string) => void;
  tab: PayoutsTab;
  onTab: (tab: PayoutsTab) => void;
}
