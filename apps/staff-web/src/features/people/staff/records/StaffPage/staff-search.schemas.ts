import { staffListQuerySchema, staffListStateSchema } from '@ab/shared';
import { z } from 'zod';

const shape = staffListQuerySchema.shape;
const loose = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

/**
 * What the list keeps in the URL: its search and filters, and the cursors walked, so a reload or
 * the way back from a file shows the same page. A value that does not parse is dropped.
 */
const staffSearchSchema = z.object({
  q: loose(shape.q),
  department: loose(shape.department),
  // Without the query's own default, which would write «working» into every address.
  state: loose(staffListStateSchema),
  papers: loose(shape.papers),
  after: loose(z.array(shape.cursor.unwrap()).max(200)),
});
export type StaffSearch = z.infer<typeof staffSearchSchema>;

export const parseStaffSearch = (raw: Record<string, unknown>): StaffSearch =>
  staffSearchSchema.parse(raw);
