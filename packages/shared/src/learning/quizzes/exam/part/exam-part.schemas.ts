import { z } from 'zod';
import { ayahCount } from '../../../../reports';
import { typedText } from '../../primitives';

export const ayahRange = z
  .strictObject({ surah: z.int().min(1).max(114), from: z.int().min(1), to: z.int().min(1) })
  .refine(({ surah, from, to }) => from <= to && to <= ayahCount(surah), 'ayahs_outside');
export type AyahRange = z.infer<typeof ayahRange>;

/** More than the 114 surahs: what a child knows may be many pieces of one surah. */
const MOST_RANGES = 300;

/** What is heard: a part of the mushaf, or anything else in the teacher's own words. */
export const examPart = z.discriminatedUnion('by', [
  z.strictObject({ by: z.literal('ayahs'), ranges: z.array(ayahRange).min(1).max(MOST_RANGES) }),
  z.strictObject({ by: z.literal('words'), text: typedText(200) }),
]);
export type ExamPart = z.infer<typeof examPart>;

export const placeNo = z.int().min(1).max(5);

/** `waiting`: not heard yet. Without it an exam broken off looks like one without a mistake. */
export const placeState = z.enum(['waiting', 'heard', 'skipped']);
export type PlaceState = z.infer<typeof placeState>;

/** `range` is null in an exam with numbers only. */
export const examPlace = z.strictObject({
  no: placeNo,
  range: ayahRange.nullable(),
  state: placeState,
});
export type ExamPlace = z.infer<typeof examPlace>;
