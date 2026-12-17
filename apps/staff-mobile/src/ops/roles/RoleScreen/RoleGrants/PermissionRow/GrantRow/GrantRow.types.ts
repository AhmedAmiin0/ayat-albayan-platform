import type { Permission } from '@ab/catalog';

export interface GrantRowProps {
  grant: Permission;
  grants: readonly Permission[];
  locked: boolean;
  onToggle: (key: Permission) => void;
}
