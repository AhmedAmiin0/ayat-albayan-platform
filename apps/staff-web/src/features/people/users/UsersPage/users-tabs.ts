import { t, type TabOption } from '@ab/web-kit';
import type { UsersTab } from './users-tab.schemas';

export const USERS_TABS_ID = 'users';

/** The online tab carries how many are online now as a neutral count. */
export const usersTabs = (online: number | undefined): TabOption<UsersTab>[] => [
  { value: 'accounts', label: t.users.tabs.accounts },
  { value: 'online', label: t.users.tabs.online, count: online },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const usersTabSearchOf = (tab: UsersTab) => ({
  tab: tab === 'accounts' ? undefined : tab,
});
