import { z } from 'zod';
import { quarters } from '../../points';
import { schemeKey } from '../../schemes';
import { placeNo } from '../part';

/** `points` is null while the examiner has not given that part yet. */
export const examPartSum = z.strictObject({
  key: schemeKey,
  points: quarters.nullable(),
  out_of: quarters,
});
export type ExamPartSum = z.infer<typeof examPartSum>;

const byKey = z.record(schemeKey, z.int().min(0));

/**
 * `heard` is false while the place still waits. `counts` by kind, `costs` in quarter points by each
 * part that is marked by taps.
 */
export const examPlaceSum = z.strictObject({
  no: placeNo,
  heard: z.boolean(),
  lost: z.boolean(),
  counts: byKey,
  costs: byKey,
});
export type ExamPlaceSum = z.infer<typeof examPlaceSum>;

export const examSum = z.strictObject({
  points: z.int().min(0),
  out_of: z.int().min(0),
  parts: z.array(examPartSum),
  places: z.array(examPlaceSum),
});
export type ExamSum = z.infer<typeof examSum>;

export const finishRefusalCode = z.enum(['no_place_heard', 'places_left', 'part_missing']);
export type FinishRefusal = z.infer<typeof finishRefusalCode>;
