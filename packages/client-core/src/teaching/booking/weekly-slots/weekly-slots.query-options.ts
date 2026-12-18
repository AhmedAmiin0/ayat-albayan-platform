import { bookingRoutes, salesBookingRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { WeeklySlotsInput, WeeklySlotsRead } from './weekly-slots.types';

/** A booking elsewhere changes the grid; half a minute keeps a reopened picker honest. */
const FRESH_MS = 30_000;

export const weeklySlotsKeys = bookingRoutes.weeklySlots.key;
export const salesWeeklySlotsKeys = salesBookingRoutes.weeklySlots.key;

/** The admin's lesson days picker (docs/75): each weekday's times over the course's weeks. */
export function weeklySlotsQueryOptions(call: Call, query: WeeklySlotsInput): WeeklySlotsRead {
  return { ...routeQuery(call, bookingRoutes.weeklySlots, query), staleTime: FRESH_MS };
}

/** The assistant's: the same read under /sales, her students only. */
export function salesWeeklySlotsQueryOptions(
  call: Call,
  query: WeeklySlotsInput,
): WeeklySlotsRead {
  return { ...routeQuery(call, salesBookingRoutes.weeklySlots, query), staleTime: FRESH_MS };
}
