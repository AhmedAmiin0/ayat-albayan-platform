import type { Permission } from '@ab/catalog';

/**
 * The nav's `can` with the automations section switched: while crm_automations_enabled is off
 * no automations entry shows, whatever the keys say; every other entry is untouched.
 */
export const automationsNavCan =
  (can: (key: Permission) => boolean, on: boolean) =>
  (key: Permission): boolean =>
    can(key) && (on || key !== 'automation.manage');
