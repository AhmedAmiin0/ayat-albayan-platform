import type { RoleView } from '@ab/catalog';

export interface RolesScreenState {
  roles: readonly RoleView[] | undefined;
  loading: boolean;
  /** The read failed and nothing is cached. */
  failed: boolean;
  retry: () => void;
}
