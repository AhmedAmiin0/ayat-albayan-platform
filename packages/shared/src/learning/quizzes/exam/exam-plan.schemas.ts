import { z } from 'zod';
import { schemeBody } from '../schemes';
import { examPart, placeNo } from './part';

/** How much is heard at each place, by the name of the length: see `placesOf`. */
export const placeLength = z.enum(['half_page']);
export type PlaceLength = z.infer<typeof placeLength>;

/** The body of an oral exam. The scheme is a copy: an edit later never touches a result. */
export const examPlan = z.strictObject({
  part: examPart,
  count: placeNo,
  place_length: placeLength,
  scheme: schemeBody,
});
export type ExamPlan = z.infer<typeof examPlan>;
