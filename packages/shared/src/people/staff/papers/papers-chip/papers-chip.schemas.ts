import { z } from 'zod';
import { paperKindNamesSchema } from '../paper-kinds';

/** One line for all papers of a person, worst first; `past_keep` only of who has left. */
export const PAPERS_CHIP_STATES = ['missing', 'ended', 'ending', 'past_keep', 'complete'] as const;
export const papersChipStateSchema = z.enum(PAPERS_CHIP_STATES);
export type PapersChipState = z.infer<typeof papersChipStateSchema>;

export const papersChipSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('missing'), count: z.int().min(1) }),
  z.object({ state: z.literal('ended'), kind: paperKindNamesSchema }),
  z.object({ state: z.literal('ending'), kind: paperKindNamesSchema, days_left: z.int().min(0) }),
  z.object({ state: z.literal('past_keep'), count: z.int().min(1) }),
  z.object({ state: z.literal('complete') }),
]);
export type PapersChip = z.infer<typeof papersChipSchema>;
