import { z } from 'zod';
import { quarters } from '../points';
import { schemeKey } from '../schemes';
import { ayahRange, examPlace, placeNo } from './part';

/** How the places came to be: the result tells of a new draw and of each place swapped away. */
const examDraw = z.strictObject({
  seed: z.int(),
  redrawn: z.int().min(0),
  swapped: z.array(z.strictObject({ no: placeNo, was: ayahRange })).max(200),
});

/**
 * What an oral attempt keeps beside its taps. `draw` is null in an exam with numbers only, and
 * `given` holds the quarter points of the parts the examiner gives, by their key.
 */
export const examSitting = z.strictObject({
  places: z
    .array(examPlace)
    .min(1)
    .refine((places) => new Set(places.map(({ no }) => no)).size === places.length, 'same_place'),
  draw: examDraw.nullable(),
  given: z.record(schemeKey, quarters),
});
export type ExamSitting = z.infer<typeof examSitting>;
