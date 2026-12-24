import type { Permission } from '@ab/catalog';

const LIST_KEYS: readonly Permission[] = ['staff.read', 'staff.papers'];

/** The menu's `can` with the staff file switched: off, no key opens the list of the staff. */
export const hrNavCan =
  (can: (key: Permission) => boolean, on: boolean) =>
  (key: Permission): boolean =>
    can(key) && (on || !LIST_KEYS.includes(key));
