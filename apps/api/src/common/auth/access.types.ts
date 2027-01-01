import type { Permission } from '@ab/catalog';
import type { Role } from './verify-token';

/** What the database says a user is (profiles.role) and may do, read and cached together. */
export interface UserAccess {
  role: Role | null;
  permissions: readonly Permission[];
}
