import type { Permission } from '@ab/catalog';

/**
 * The nav's `can` with the campaigns switched: while crm_broadcasts_enabled is off no campaigns
 * entry shows, whatever the keys say; every other entry is untouched.
 */
export const campaignsNavCan =
  (can: (key: Permission) => boolean, on: boolean) =>
  (key: Permission): boolean =>
    can(key) && (on || key !== 'broadcast.send');
