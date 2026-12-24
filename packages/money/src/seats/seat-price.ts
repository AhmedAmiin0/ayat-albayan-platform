import type { SeatShare } from './seats.types';

/** The part of the price that belongs to the lessons left, to the nearest hundredth. */
export function lateSeatPrice({ priceMinor, all, left }: SeatShare): number {
  const isShare = all >= 1 && left >= 0 && left <= all;
  if (!isShare) throw new RangeError(`${left} of ${all} lessons is no share of a seat`);
  return Math.round((priceMinor * left) / all);
}
