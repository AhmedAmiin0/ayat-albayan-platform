import { assertCount, shareOf } from './seat-share';
import type { SeatSale, SoldSeat } from './seats.types';

/**
 * What a child gets and pays who joins now: the lessons left, at the price of one lesson of the
 * course. Lessons added beyond the course are had for nothing.
 */
export function sellSeat({ priceMinor, meetings, left }: SeatSale): SoldSeat {
  assertCount('price', priceMinor);
  assertCount('lessons', meetings, 1);
  assertCount('lessons left', left, 1);
  const lessons = Math.min(left, meetings);
  return { lessons, priceMinor: shareOf({ priceMinor, all: meetings, part: lessons }) };
}
