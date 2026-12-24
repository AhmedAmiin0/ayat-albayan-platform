import { z } from 'zod';
import { ayahCount } from '../../../../reports';

export const ayahRange = z
  .strictObject({ surah: z.int().min(1).max(114), from: z.int().min(1), to: z.int().min(1) })
  .refine(({ surah, from, to }) => from <= to && to <= ayahCount(surah), 'ayahs_outside');
export type AyahRange = z.infer<typeof ayahRange>;

/** What is heard: a part of the mushaf, or anything else in the teacher's own words. */
export const examPart = z.discriminatedUnion('by', [
  z.strictObject({ by: z.literal('ayahs'), ranges: z.array(ayahRange).min(1).max(114) }),
  z.strictObject({ by: z.literal('words'), text: z.string().trim().min(1).max(200) }),
]);
export type ExamPart = z.infer<typeof examPart>;

export const placeNo = z.int().min(1).max(5);

/** `range` is null in an exam with numbers only. */
export const examPlace = z.strictObject({
  no: placeNo,
  range: ayahRange.nullable(),
  skipped: z.boolean(),
});
export type ExamPlace = z.infer<typeof examPlace>;
