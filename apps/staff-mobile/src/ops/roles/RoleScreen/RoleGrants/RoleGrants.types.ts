import type { Permission, RoleView } from '@ab/catalog';
import type { GrantItem } from '@/ops/roles/role-grants.types';
import type { RoleActionsProps } from './RoleActions';

export interface RoleGrantsProps {
  role: RoleView;
}

export interface RoleGrantsState {
  /** What may change on this role; none for a custom role. */
  hint: string | undefined;
  rows: GrantItem[];
  /** The draft while editing, else the saved grants. */
  grants: readonly Permission[];
  /** The system admin and the family roles: shown, never changed. */
  locked: boolean;
  toggle: (key: Permission) => void;
  toggleArea: (keys: readonly Permission[]) => void;
  actions: RoleActionsProps;
}
