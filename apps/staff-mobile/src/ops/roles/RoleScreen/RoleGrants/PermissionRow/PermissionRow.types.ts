import type { Permission } from '@ab/catalog';
import type { GrantItem } from '@/ops/roles/role-grants.types';

export interface PermissionRowProps {
  item: GrantItem;
  grants: readonly Permission[];
  locked: boolean;
  onToggle: (key: Permission) => void;
  onToggleArea: (keys: readonly Permission[]) => void;
}
