import { z } from 'zod';

/** The tabs of the settings page, in the order of the board; a part not built has none. */
export const HR_TABS = ['parts', 'papers', 'departments'] as const;
export const hrTabSchema = z.enum(HR_TABS);
export type HrTab = z.infer<typeof hrTabSchema>;

/** `?tab=`; one that does not parse is dropped and the parts show. */
const hrSettingsSearchSchema = z.object({ tab: hrTabSchema.optional().catch(undefined) });
type HrSettingsSearch = z.infer<typeof hrSettingsSearchSchema>;

export const parseHrSettingsSearch = (raw: Record<string, unknown>): HrSettingsSearch =>
  hrSettingsSearchSchema.parse(raw);
