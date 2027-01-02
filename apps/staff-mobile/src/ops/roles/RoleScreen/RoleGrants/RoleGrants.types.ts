import type { Permission, RoleView } from '@ab/catalog';
import type { GrantItem } from '@/ops/roles/role-grants.types';
import type { RoleActionsProps } from './RoleActions';
import type { RoleResetProps } from './RoleReset';

export interface RoleGrantsProps {
  role: RoleView;
}

/** An edit not saved yet. */
export interface GrantsDraft {
  grants: Permission[];
  /** What the role held when the edit began. */
  seen: readonly Permission[];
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
  /** The bar under the list: «unsaved», the last write's line and Save. */
  actions: RoleActionsProps;
  /** «Restore defaults» at the list's end. */
  reset: RoleResetProps;
}
