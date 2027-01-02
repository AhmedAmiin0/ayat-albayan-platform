import { id, instant, localDate } from '@ab/core';
import { z } from 'zod';

/** One person of staff_papers_ending: what remindersDue works from, and whom to tell. */
export const staffEndingRowSchema = z.object({
  profile_id: id().nullable(),
  owner: z.object({ ended_on: localDate.nullable() }),
  papers: z.array(
    z.object({
      id: id(),
      kind_id: id(),
      contract_id: id().nullable(),
      valid_until: localDate.nullable(),
      accepted_at: instant.nullable(),
    }),
  ),
  contracts: z.array(z.object({ id: id(), from_day: localDate, until_day: localDate.nullable() })),
});
export type StaffEndingRow = z.infer<typeof staffEndingRowSchema>;
