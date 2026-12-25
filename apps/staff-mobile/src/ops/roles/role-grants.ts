import {
  isEditableSystemRole,
  permissionGroups,
  userRoleSchema,
  type Permission,
  type PermissionGroup,
  type RoleView,
} from '@ab/catalog';
import { z } from 'zod';
import type { GrantItem } from './role-grants.types';
import { roleKindSchema, type ResetStep, type RoleKind } from './role.schemas';

const SYSTEM_KINDS = z.partialRecord(userRoleSchema, roleKindSchema).readonly().decode({
  admin: 'fixedAdmin',
  guardian: 'portal',
  student: 'portal',
});

const LOCKED = z.record(roleKindSchema, z.boolean()).readonly().decode({
  fixedAdmin: true,
  portal: true,
  editable: false,
  custom: false,
});

/** How far a role's grants may change; the API refuses the same (admin_role_fixed…). */
export function roleKind(role: RoleView): RoleKind {
  const key = userRoleSchema.safeParse(role.key);
  const system = role.is_system && key.success ? SYSTEM_KINDS[key.data] : undefined;
  const editable = role.is_system && isEditableSystemRole(role.key);
  return system ?? (editable ? 'editable' : 'custom');
}

export const grantsLocked = (kind: RoleKind): boolean => LOCKED[kind];

/** POST /roles/:id/reset answers not_system_role for anything else. */
export const canReset = (kind: RoleKind): boolean => kind === 'editable';

const askStep = (asking: boolean): ResetStep => (asking ? 'asking' : 'offer');

export const resetStep = (kind: RoleKind, asking: boolean): ResetStep =>
  canReset(kind) ? askStep(asking) : 'hidden';

const catalogueOrder = (): Permission[] => permissionGroups().flatMap((g) => g.keys);

const inOrder = (held: ReadonlySet<Permission>): Permission[] =>
  catalogueOrder().filter((key) => held.has(key));

export function toggleGrant(grants: readonly Permission[], key: Permission): Permission[] {
  const held = new Set(grants);
  const next = held.has(key) ? [...grants].filter((g) => g !== key) : [...grants, key];
  return inOrder(new Set(next));
}

/** Every grant of the area is held (an empty area never is). */
export const areaFull = (grants: readonly Permission[], keys: readonly Permission[]): boolean =>
  keys.length > 0 && keys.every((key) => grants.includes(key));

/** Selects the whole area, or clears it when every grant of it is already held. */
export function toggleArea(grants: readonly Permission[], keys: readonly Permission[]) {
  const clear = areaFull(grants, keys);
  const rest = grants.filter((g) => !keys.includes(g));
  return inOrder(new Set(clear ? rest : [...rest, ...keys]));
}

export function grantsChanged(draft: readonly Permission[], saved: readonly Permission[]) {
  const held = new Set(saved);
  return draft.length !== saved.length || draft.some((key) => !held.has(key));
}

/** Each area with its grants under it, in the order given. */
export const grantRows = (groups: readonly PermissionGroup[]): GrantItem[] =>
  groups.flatMap((group): GrantItem[] => [
    { kind: 'area', id: `area:${group.area}`, area: group.area, keys: group.keys },
    ...group.keys.map((key): GrantItem => ({ kind: 'grant', id: `grant:${key}`, key })),
  ]);

/** The cached list with `view` in its row's place; no list yet stays none. */
export const replaceRole = (list: readonly RoleView[] | undefined, view: RoleView) =>
  list?.map((role) => (role.id === view.id ? view : role));
