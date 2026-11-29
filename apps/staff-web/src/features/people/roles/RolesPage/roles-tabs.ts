import { t, type TabOption } from '@ab/web-kit';
import type { RolesTab } from './roles-tab.schemas';
import type { RolesTabCounts } from './RolesPage.types';

const P = t.permissions.page;

export const ROLES_TABS_ID = 'roles';

export const rolesTabs = (counts: RolesTabCounts): TabOption<RolesTab>[] => [
  { value: 'roles', label: P.roles, count: counts.roles },
  { value: 'users', label: P.users, count: counts.users },
];

/** The route's search for a tab: the default tab leaves `?tab=` out. */
export const rolesTabSearchOf = (tab: RolesTab) => ({
  tab: tab === 'roles' ? undefined : tab,
});
