import { ayahKey, markKind, wordKey } from '@ab/shared';
import { pageNumber } from '@ab/shared/mushaf';
import { z } from 'zod';

/** What a leader keeps of the page across a reload (docs/73): no pointers, no own browsing. */
export const savedMushaf = z.object({
  open: z.boolean(),
  page: pageNumber,
  follow: z.boolean(),
  studentPerm: z.boolean(),
  marks: z.record(wordKey, markKind),
  shades: z.record(ayahKey, z.literal(true)),
});
export type SavedMushaf = z.infer<typeof savedMushaf>;

export const savedMushafValue = z.object({ state: savedMushaf, version: z.number() });
