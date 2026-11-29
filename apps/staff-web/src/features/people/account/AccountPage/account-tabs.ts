import { t, type TabOption } from '@ab/web-kit';
import type { AccountTab } from './account-tab.schemas';

export const ACCOUNT_TABS_ID = 'account';

export const accountTabs = (): TabOption<AccountTab>[] => [
  { value: 'profile', label: t.account.tabs.profile },
  { value: 'security', label: t.account.tabs.security },
  { value: 'appearance', label: t.account.tabs.appearance },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const accountTabSearchOf = (tab: AccountTab) => ({
  tab: tab === 'profile' ? undefined : tab,
});
