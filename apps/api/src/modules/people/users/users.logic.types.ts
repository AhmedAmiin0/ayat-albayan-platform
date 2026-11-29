import type { Permission, UserRole } from '@ab/catalog';
import type { RoleRecord } from '@/modules/people/roles';

export type Grants = readonly Permission[];

export type AdminProblem = 'last_admin' | 'self_lockout';

export interface RoleChoice {
  role: UserRole;
  role_id: string | null;
}

export type Roles = readonly RoleRecord[];

export type Chosen =
  | { choice: RoleChoice; record: RoleRecord }
  | 'unknown_role'
  | 'role_mismatch'
  | null;

export interface RoleMove {
  from: UserRole;
  to: UserRole;
  linked: boolean;
  /** The request names the record (linked_id or new_teacher). */
  named: boolean;
}
