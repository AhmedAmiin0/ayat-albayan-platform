import { id, instant, localDate } from '@ab/core';
import { paperKindRefSchema, paperMimeSchema } from '@ab/shared';
import { z } from 'zod';

/** A paper with its kind and, for a contract paper, the contract it ends with. */
export const staffPaperRowSchema = z.object({
  id: id(),
  kind_id: id(),
  kind: paperKindRefSchema.extend({ remind_days: z.array(z.int()) }),
  contract_id: id().nullable(),
  contract: z.object({ id: id(), until_day: localDate.nullable() }).nullable(),
  title: z.string().nullable(),
  /** As it is stored, with the marker of the store the file is in. */
  path: z.string(),
  mime: paperMimeSchema,
  size: z.int(),
  valid_until: localDate.nullable(),
  accepted_at: instant.nullable(),
  created_at: instant,
});
export type StaffPaperRow = z.infer<typeof staffPaperRowSchema>;
