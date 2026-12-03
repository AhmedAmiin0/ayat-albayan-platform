import type { ComponentProps } from 'react';
import type { TabOption } from '@ab/web-kit';
import type { StaffPresenceBody } from '@/features/platform/presence';
import type { UsersAccountsProps } from '@/features/people/users/UsersPage/UsersAccounts';
import type { UsersTab } from '@/features/people/users/UsersPage/users-tab.schemas';

export interface UsersPanelsProps {
  tabs: TabOption<UsersTab>[];
  panel: UsersTab;
  onTab: (tab: UsersTab) => void;
  accounts: UsersAccountsProps;
  presence: ComponentProps<typeof StaffPresenceBody>;
}
