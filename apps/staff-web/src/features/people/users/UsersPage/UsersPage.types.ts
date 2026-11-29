import type { UsersTab } from './users-tab.schemas';

export interface UsersPageProps {
  tab: UsersTab;
  onTab: (tab: UsersTab) => void;
}
