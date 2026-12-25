import type { PointsSum } from './points.schemas';

const QUARTERS = 4;

export const toQuarters = (points: number): number => Math.round(points * QUARTERS);

export const fromQuarters = (quarters: number): number => quarters / QUARTERS;

export const totalOf = (points: readonly number[]): number =>
  points.reduce((sum, one) => sum + one, 0);

/** Compared by multiplying, so an edge like 80 of 100 never depends on rounding. */
export const reaches = (sum: PointsSum, percent: number): boolean =>
  sum.out_of > 0 && sum.points * 100 >= percent * sum.out_of;

export const isSum = (sum: PointsSum): boolean => sum.points <= sum.out_of;
