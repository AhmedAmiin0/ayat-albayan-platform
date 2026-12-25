import type { SeatRefund } from './seats.schemas';

export interface SeatSale {
  /** The price of the whole course. */
  priceMinor: number;
  /** How many lessons the course is sold with, 1 to 60. */
  meetings: number;
  /** Lessons of the group still to come, the owed ones counted in (lessonsLeft of @ab/schedule). */
  left: number;
}

/** Kept with the seat: a course that grows or shrinks later changes nothing about it. */
export interface SoldSeat {
  priceMinor: number;
  /** The lessons this price is for. */
  lessons: number;
}

export interface SeatClosing extends SoldSeat {
  /**
   * The lessons that count for this seat and have begun (lessonsHad of @ab/schedule). A visit, or
   * a lesson of another seat of the child, is none.
   */
  had: number;
  /** The sum of the seat's payment lines, money given back counted off. */
  paidMinor: number;
  refund: SeatRefund;
}

/** The four parts of the price; they add up to it, or to what was paid when that is more. */
export interface SeatSettlement {
  keptMinor: number;
  /** Goes to the family, or with the child to its next seat. */
  backMinor: number;
  /** Lessons had that nobody paid for yet. */
  owedMinor: number;
  /** Never asked for: unpaid lessons the child does not get. */
  droppedMinor: number;
}
