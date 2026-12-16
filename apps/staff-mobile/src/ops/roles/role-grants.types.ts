import type { Permission, PermissionArea } from '@ab/catalog';

/** One row of the grants list: an area's heading with its «select all», or one grant. */
export type GrantItem =
  | { kind: 'area'; id: string; area: PermissionArea; keys: readonly Permission[] }
  | { kind: 'grant'; id: string; key: Permission };
