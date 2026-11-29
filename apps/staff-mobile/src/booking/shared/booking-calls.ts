import { bookingCalls, salesBookingCalls } from '@ab/client-core';
import { call } from '@ab/mobile-kit';

const client = call;

/** The admin's booking routes, or the assistant's mirror scoped to her own leads (docs/16). */
export const bookingCallsOf = { admin: bookingCalls(client), sales: salesBookingCalls(client) };
