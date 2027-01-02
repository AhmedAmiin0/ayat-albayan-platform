import {
  isEditableSystemRole,
  permissionGroups,
  type Permission,
  type RoleCreate,
  type RoleUpdate,
  type RoleView,
  type StaffRole,
} from '@ab/catalog';

export interface RoleForm {
  name_ar: string;
  name_en: string;
  base_role: StaffRole;
  permissions: Permission[];
  /** What the role held when it was read: the save says it, so nothing unseen is taken away. */
  seen: Permission[];
}

/** The rights of a role as just read. */
export const rightsRead = ({ permissions }: RoleView): Pick<RoleForm, 'permissions' | 'seen'> => ({
  permissions: [...permissions],
  seen: [...permissions],
});

export function roleForm(role: RoleView | null): RoleForm {
  if (!role) return { name_ar: '', name_en: '', base_role: 'admin', permissions: [], seen: [] };
  const base =
    role.base_role === 'guardian' || role.base_role === 'student' ? 'admin' : role.base_role;
  return {
    name_ar: role.name_ar,
    name_en: role.name_en ?? '',
    base_role: base,
    ...rightsRead(role),
  };
}

/** Catalog order, no duplicates. */
function ordered(set: ReadonlySet<Permission>): Permission[] {
  return permissionGroups()
    .flatMap((g) => g.keys)
    .filter((p) => set.has(p));
}

export function togglePermission(form: RoleForm, permission: Permission): RoleForm {
  const set = new Set(form.permissions);
  if (set.has(permission)) set.delete(permission);
  else set.add(permission);
  return { ...form, permissions: ordered(set) };
}

export type GroupState = 'all' | 'some' | 'none';

export function groupState(
  permissions: readonly Permission[],
  keys: readonly Permission[],
): GroupState {
  const held = keys.filter((k) => permissions.includes(k)).length;
  if (held === 0) return 'none';
  return held === keys.length ? 'all' : 'some';
}

/** Selects the whole area, or clears it when already fully selected. */
export function toggleGroup(form: RoleForm, keys: readonly Permission[]): RoleForm {
  const set = new Set(form.permissions);
  const all = groupState(form.permissions, keys) === 'all';
  for (const k of keys) {
    if (all) set.delete(k);
    else set.add(k);
  }
  return { ...form, permissions: ordered(set) };
}

export type RoleBody =
  | { ok: true; body: RoleCreate | RoleUpdate }
  | { ok: false; error: 'name_required' };

/** POST body for a new role; PATCH body (names + grants, never the base role) for an existing one. */
export function roleBody(
  form: RoleForm,
  input: { creating: boolean; fixedGrants: boolean },
): RoleBody {
  const name_ar = form.name_ar.trim();
  if (!name_ar) return { ok: false, error: 'name_required' };
  const name_en = form.name_en.trim() || null;
  if (input.creating)
    return {
      ok: true,
      body: { name_ar, name_en, base_role: form.base_role, permissions: form.permissions },
    };
  return {
    ok: true,
    body: input.fixedGrants
      ? { name_ar, name_en }
      : { name_ar, name_en, permissions: form.permissions, seen: form.seen },
  };
}

/** Only system teacher, sales or assistant roles are resettable; else null. */
export function resettableRole(role: RoleView | null): RoleView | null {
  return role?.is_system === true && isEditableSystemRole(role.key) ? role : null;
}

/** A system admin / guardian / student role: its grants are fixed, the dialog sends the names only. */
export function fixedGrantsOf(role: RoleView | null): 'admin' | 'portal' | null {
  if (role?.is_system !== true) return null;
  if (role.key === 'admin') return 'admin';
  return role.key === 'guardian' || role.key === 'student' ? 'portal' : null;
}
