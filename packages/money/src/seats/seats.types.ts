import type { SeatRefund } from './seats.schemas';

export interface SeatShare {
  /** The price of all lessons, in hundredths. */
  priceMinor: number;
  /** The lessons that price is for, 1 to 60. */
  all: number;
  /** Those that have not begun, the owed ones counted in (lessonsLeft of @ab/schedule). */
  left: number;
}

export interface SeatClosing extends SeatShare {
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
