import type { Permission, PermissionArea } from '@ab/catalog';

export interface AreaRowProps {
  area: PermissionArea;
  keys: readonly Permission[];
  grants: readonly Permission[];
  locked: boolean;
  onToggleArea: (keys: readonly Permission[]) => void;
}
