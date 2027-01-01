import { z } from 'zod';

/** What a closed seat gives back, the usual choice first: the lessons left, nothing, everything. */
export const SEAT_REFUNDS = ['left', 'none', 'all'] as const;
export const seatRefundSchema = z.enum(SEAT_REFUNDS);
export type SeatRefund = z.infer<typeof seatRefundSchema>;
