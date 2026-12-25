import { z } from 'zod';

/** 1000 points: the most one quiz, one exam or one part of it is worth. */
export const MOST_QUARTERS = 4000;

/** Marks are whole quarter points, so half a point off never becomes a fraction. */
export const quarters = z.int().min(0).max(MOST_QUARTERS);

export const pointsSum = z.strictObject({ points: quarters, out_of: quarters });
export type PointsSum = z.infer<typeof pointsSum>;
