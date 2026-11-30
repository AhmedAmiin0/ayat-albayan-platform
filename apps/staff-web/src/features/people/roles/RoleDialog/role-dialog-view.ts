import { STAFF_ROLES, type StaffRole } from '@ab/catalog';
import { t } from '@ab/web-kit';
import type { RoleView } from '@/features/people/roles/api';
import { fixedGrantsOf, resettableRole } from '@/features/people/roles/role-form';

const P = t.permissions.page;
const FIXED_HINT = { admin: P.adminAll, portal: P.portalFixed };

function hintOf(role: RoleView | null): string | undefined {
  const fixed = fixedGrantsOf(role);
  if (fixed) return FIXED_HINT[fixed];
  return resettableRole(role) ? P.systemEditable : undefined;
}

/** The dialog's words and switches; a system role is never deleted, its base role never moves. */
export function roleDialogView(role: RoleView | null) {
  return {
    title: role ? P.editRole : P.newRole,
    hint: hintOf(role),
    baseHint: role ? P.baseRoleFixed : P.baseRoleHint,
    canDelete: role?.is_system === false,
    fixedGrants: fixedGrantsOf(role) !== null,
    resettable: resettableRole(role),
  };
}

/** A picked base role, or admin for a value that is not a staff role. */
export const baseRoleOf = (value: string): StaffRole =>
  STAFF_ROLES.find((r) => r === value) ?? 'admin';
