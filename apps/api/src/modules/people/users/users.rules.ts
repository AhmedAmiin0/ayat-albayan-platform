import type { LinkKind } from '@ab/shared';
import { permissionSchema, userRoleSchema, type Permission, type UserRole } from '@ab/catalog';
import { z } from 'zod';
import { isSystemAdmin, roleView, type RoleRecord } from '@/modules/people/roles';
import { forbidden } from '@/common/http/errors';
import { assertOutranks, isSystemAdminProfile, missingFor, type UserState } from './users.logic';
import type { StaffProfile } from './store/users.store';

// Who may touch whom (review of the users-control PR, M2-M4). The actor's own profile comes from
// the DB state, not from the JWT claim, so a demotion applies at once.

export interface Actor {
  id: string;
  permissions: readonly Permission[];
}

/** The signed-in user (AuthUser) as an Actor; no permissions claim = none. */
export const actorOf = (user: { id: string; permissions?: readonly Permission[] }): Actor => ({
  id: user.id,
  permissions: user.permissions ?? [],
});

/**
 * users.write alone must not reach the record behind a login: a teacher / student / guardian login
 * needs the matching write permission of its table too (create, reset, sign-out, disable, enable,
 * update, delete, and the link pickers).
 */
export const RECORD_WRITE = z
  .record(userRoleSchema, permissionSchema.nullable())
  .readonly()
  .decode({
    admin: null,
    teacher: 'teachers.write',
    guardian: 'guardians.write',
    assistant: null,
    sales: null,
    student: 'students.write',
  });

interface Refusal {
  code: string;
  details?: Record<string, unknown>;
}

const lacking = (permission: Permission): Refusal => ({
  code: 'permission_not_held',
  details: { permission },
});
const myProfile = (state: UserState, actor: Actor): StaffProfile | undefined =>
  state.profiles.find((p) => p.id === actor.id);
const isSystemAdminActor = (state: UserState, actor: Actor): boolean => {
  const me = myProfile(state, actor);
  return me !== undefined && isSystemAdminProfile(state, me);
};

function recordRefusal(actor: Actor, role: UserRole): Refusal | null {
  const need = RECORD_WRITE[role];
  return need && !actor.permissions.includes(need) ? lacking(need) : null;
}

const needsAdminActor = (actor: Actor, state: UserState, role: RoleRecord): boolean =>
  role.base_role === 'admin' && myProfile(state, actor)?.role !== 'admin';

const needsSystemAdminActor = (actor: Actor, state: UserState, role: RoleRecord): boolean =>
  isSystemAdmin(role) && !isSystemAdminActor(state, actor);

/** The record write the role's base needs, then any grant of the role the actor lacks. */
function grantRefusal(actor: Actor, state: UserState, role: RoleRecord): Refusal | null {
  const gap = missingFor(actor.permissions, roleView(state, role).permissions);
  return recordRefusal(actor, role.base_role) ?? (gap ? lacking(gap) : null);
}

/**
 * Why the actor may not give a login `role` (create, or a role change); null = may. Admin-base
 * roles (custom ones too) need an admin actor; the system admin role needs a system admin; then the
 * usual "no role beyond your own grants".
 */
function assignRefusal(actor: Actor, state: UserState, role: RoleRecord): Refusal | null {
  if (needsAdminActor(actor, state, role)) return { code: 'admin_role_only' };
  if (needsSystemAdminActor(actor, state, role)) return { code: 'system_admin_only' };
  return grantRefusal(actor, state, role);
}

export function assertMayAssign(actor: Actor, state: UserState, role: RoleRecord): void {
  const refusal = assignRefusal(actor, state, role);
  if (refusal) throw forbidden(refusal.code, refusal.details);
}

export const canAssign = (actor: Actor, state: UserState, role: RoleRecord): boolean =>
  assignRefusal(actor, state, role) === null;

/**
 * 403 unless the actor may change this existing login: only a system admin touches a system admin.
 */
export function assertMayTouch(actor: Actor, state: UserState, target: StaffProfile): void {
  if (isSystemAdminProfile(state, target) && !isSystemAdminActor(state, actor))
    throw forbidden('system_admin_only');
  const refusal = recordRefusal(actor, target.role);
  if (refusal) throw forbidden(refusal.code, refusal.details);
  assertOutranks(actor.permissions, state, target);
}

/** 403 unless the actor holds the write permission of the table whose records the picker lists. */
export function assertMayList(actor: Actor, kind: LinkKind): void {
  const refusal = recordRefusal(actor, kind);
  if (refusal) throw forbidden(refusal.code, refusal.details);
}
