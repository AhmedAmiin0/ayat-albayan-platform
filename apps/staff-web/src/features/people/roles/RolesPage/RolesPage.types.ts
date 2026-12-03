import type { RoleView, StaffUserView } from '@/features/people/roles/api';
import type { RolesTab } from './roles-tab.schemas';

export interface RolesPageProps {
  tab: RolesTab;
  onTab: (tab: RolesTab) => void;
}

/** Rows per tab; none until that list has loaded. */
export interface RolesTabCounts {
  roles?: number | undefined;
  users?: number | undefined;
}

export interface RolesPanelData {
  roles?: readonly RoleView[] | undefined;
  users?: readonly StaffUserView[] | undefined;
}

export interface RolesPanels {
  rolesList?: readonly RoleView[] | undefined;
  usersList?: { roles: readonly RoleView[]; users: readonly StaffUserView[] } | undefined;
}
