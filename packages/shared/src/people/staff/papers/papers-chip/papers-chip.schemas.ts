import { z } from 'zod';

/** One line for all papers of a person, worst first. */
export const PAPERS_CHIP_STATES = ['missing', 'ended', 'ending', 'complete'] as const;
export const papersChipStateSchema = z.enum(PAPERS_CHIP_STATES);
export type PapersChipState = z.infer<typeof papersChipStateSchema>;

/** `kind` is the paper kind's own name, as the academy typed it. */
export const papersChipSchema = z.discriminatedUnion('state', [
  z.object({ state: z.literal('missing'), count: z.int().min(1) }),
  z.object({ state: z.literal('ended'), kind: z.string() }),
  z.object({ state: z.literal('ending'), kind: z.string(), days_left: z.int().min(0) }),
  z.object({ state: z.literal('complete') }),
]);
export type PapersChip = z.infer<typeof papersChipSchema>;
