import { z } from 'zod';

export const ROLES_TABS = ['roles', 'users'] as const;
export const rolesTabSchema = z.enum(ROLES_TABS);
export type RolesTab = z.infer<typeof rolesTabSchema>;

/** `?tab=`; roles is the default and has no `?tab=`, anything else is dropped. */
export const rolesTabSearch = z.object({
  tab: rolesTabSchema.optional().catch(undefined),
});
export type RolesTabSearch = z.infer<typeof rolesTabSearch>;
