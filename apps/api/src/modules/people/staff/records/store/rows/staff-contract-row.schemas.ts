import { staffContractSchema } from '@ab/shared';
import { z } from 'zod';

/** A stored contract; how it stands today is worked out from it, never stored. */
export const staffContractRowSchema = staffContractSchema
  .omit({ state: true, days_left: true })
  .extend({
    /** As the database wrote it: a change goes through only while it is still this one. */
    updated_at: z.string(),
  });
export type StaffContractRow = z.infer<typeof staffContractRowSchema>;
