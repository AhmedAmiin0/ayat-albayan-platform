import { lateSeatPrice } from './seat-price';
import type { SeatRefund } from './seats.schemas';
import type { SeatClosing, SeatSettlement } from './seats.types';

/** The lessons had: the price less the lessons left, so both parts always add up to it. */
const usedMinor = (seat: SeatClosing): number => seat.priceMinor - lateSeatPrice(seat);

/** What the academy may keep, for each choice; more than the price never. */
const DUE: Record<SeatRefund, (seat: SeatClosing) => number> = {
  left: usedMinor,
  none: (seat) => Math.max(usedMinor(seat), Math.min(seat.paidMinor, seat.priceMinor)),
  all: () => 0,
};

export function settleSeat(seat: SeatClosing): SeatSettlement {
  const due = DUE[seat.refund](seat);
  const keptMinor = Math.min(seat.paidMinor, due);
  const backMinor = seat.paidMinor - keptMinor;
  const owedMinor = due - keptMinor;
  const droppedMinor = Math.max(0, seat.priceMinor - seat.paidMinor - owedMinor);
  return { keptMinor, backMinor, owedMinor, droppedMinor };
}
