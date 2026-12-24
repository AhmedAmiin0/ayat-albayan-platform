import { z } from 'zod';

/** Marks are whole quarter points, so half a point off never becomes a fraction. */
export const quarters = z.int().min(0).max(4000);

export const pointsSum = z.strictObject({ points: quarters, out_of: quarters });
export type PointsSum = z.infer<typeof pointsSum>;
