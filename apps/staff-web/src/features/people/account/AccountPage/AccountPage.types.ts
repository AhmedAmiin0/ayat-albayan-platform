import type { AccountTab } from './account-tab.schemas';

export interface AccountPageProps {
  tab: AccountTab;
  onTab: (tab: AccountTab) => void;
}

export type AccountPanel = AccountTab | 'loading' | 'error';
