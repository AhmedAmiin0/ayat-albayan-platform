import { z } from 'zod';

export const USERS_TABS = ['accounts', 'online'] as const;
export const usersTabSchema = z.enum(USERS_TABS);
export type UsersTab = z.infer<typeof usersTabSchema>;

/** `?tab=`; accounts is the default and has no `?tab=`, anything else is dropped. */
export const usersTabSearch = z.object({
  tab: usersTabSchema.optional().catch(undefined),
});
export type UsersTabSearch = z.infer<typeof usersTabSearch>;
