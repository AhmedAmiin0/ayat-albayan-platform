import { z } from 'zod';

export const DASHBOARD_TABS = ['today', 'work', 'week', 'money', 'leads'] as const;
export const dashboardTabSchema = z.enum(DASHBOARD_TABS);
export type DashboardTab = z.infer<typeof dashboardTabSchema>;

/** `?tab=`; today is the default and has no `?tab=`, anything else is dropped. */
export const dashboardTabSearch = z.object({
  tab: dashboardTabSchema.optional().catch(undefined),
});
