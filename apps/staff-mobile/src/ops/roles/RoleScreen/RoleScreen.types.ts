import type { RoleView } from '@ab/catalog';

export interface RoleScreenState {
  role: RoleView | undefined;
  title: string;
  subtitle: string | undefined;
  /** The list arrived without this role (deleted on the website meanwhile). */
  missing: boolean;
  loading: boolean;
  failed: boolean;
  retry: () => void;
  back: () => void;
}
