import { id, instant, localDate } from '@ab/core';
import { z } from 'zod';

/** One person of staff_paper_facts: what papersChip works the state of the papers out from. */
export const staffPaperFactsSchema = z.object({
  member_id: id(),
  owner: z.object({
    is_teacher: z.boolean(),
    lives_abroad: z.boolean().nullable(),
    ended_on: localDate.nullable(),
  }),
  contracts: z.array(z.object({ id: id(), until_day: localDate.nullable() })),
  papers: z.array(
    z.object({
      kind_id: id(),
      contract_id: id().nullable(),
      valid_until: localDate.nullable(),
      accepted_at: instant.nullable(),
    }),
  ),
  /** The kind of each replaced paper that was not deleted. */
  replaced: z.array(id()),
});
export type StaffPaperFacts = z.infer<typeof staffPaperFactsSchema>;
