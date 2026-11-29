import { z } from 'zod';

export const GOOGLE_TABS = ['connection', 'teachers', 'students', 'log'] as const;
export const googleTabSchema = z.enum(GOOGLE_TABS);
export type GoogleTab = z.infer<typeof googleTabSchema>;

/** `?tab=`; the connection tab is the default and has no `?tab=`, anything else is dropped. */
export const googleTabSearch = z.object({
  tab: googleTabSchema.optional().catch(undefined),
});
export type GoogleTabSearch = z.infer<typeof googleTabSearch>;
