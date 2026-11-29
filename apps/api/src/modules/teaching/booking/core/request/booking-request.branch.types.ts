import type { BookingRequest } from '@ab/shared';

/** POST /booking's lead path: a lead converted into a new guardian and student. */
export type LeadBooking = Extract<BookingRequest, { newStudent: unknown }>;
