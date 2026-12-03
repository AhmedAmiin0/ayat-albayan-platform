import type { RoleView, StaffUserView } from '@/features/people/roles/api';
import type { RolesTab } from './roles-tab.schemas';
import type { RolesPanelData, RolesPanels } from './RolesPage.types';

const PANELS: Record<RolesTab, (d: RolesPanelData) => RolesPanels> = {
  roles: (d) => ({ rolesList: d.roles }),
  users: (d) => ({ usersList: usersPanel(d.roles, d.users) }),
};

/** A role selector needs the role choices, so the list waits for both. */
function usersPanel(roles?: readonly RoleView[], users?: readonly StaffUserView[]) {
  return roles && users ? { roles, users } : undefined;
}

/** The open tab's list; the other tab's list is not rendered. */
export const rolesPanels = (tab: RolesTab, data: RolesPanelData): RolesPanels => PANELS[tab](data);

export const anyFailed = (queries: readonly { isError: boolean }[]) =>
  queries.some((q) => q.isError);

export const anyPending = (queries: readonly { isPending: boolean }[]) =>
  queries.some((q) => q.isPending);
