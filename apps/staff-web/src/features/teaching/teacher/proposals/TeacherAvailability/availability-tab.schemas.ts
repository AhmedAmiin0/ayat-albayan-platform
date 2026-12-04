import { z } from 'zod';

export const AVAILABILITY_TABS = ['weekly', 'timeOff'] as const;
export const availabilityTabSchema = z.enum(AVAILABILITY_TABS);
export type AvailabilityTab = z.infer<typeof availabilityTabSchema>;

/** `?tab=`; the weekly times are the default and have no `?tab=`, anything else is dropped. */
export const teacherAvailabilitySearch = z.object({
  tab: availabilityTabSchema.optional().catch(undefined),
});
export type TeacherAvailabilitySearch = z.infer<typeof teacherAvailabilitySearch>;
