import { z } from 'zod';

/** The parts of a file that are built; a part not built yet has no tab. */
export const STAFF_FILE_TABS = ['data', 'papers'] as const;
const staffFileTabSchema = z.enum(STAFF_FILE_TABS);
export type StaffFileTab = z.infer<typeof staffFileTabSchema>;

/** `?tab=`; one that does not parse is dropped and the details show. */
const staffFileSearchSchema = z.object({ tab: staffFileTabSchema.optional().catch(undefined) });
type StaffFileSearch = z.infer<typeof staffFileSearchSchema>;

export const parseStaffFileSearch = (raw: Record<string, unknown>): StaffFileSearch =>
  staffFileSearchSchema.parse(raw);

/** The details are the default and leave `?tab=` out. */
export const staffFileSearchOf = (tab: StaffFileTab): StaffFileSearch => ({
  tab: tab === 'data' ? undefined : tab,
});
