import type { RouteQuery } from '@ab/core';
import type { bookingRoutes, WeeklySlotsResponse } from '@ab/shared';
import type { RouteQueryContext } from '../../../core/query';

/** The same query on both bases: `studentIds` is the comma list the route reads. */
export type WeeklySlotsInput = RouteQuery<typeof bookingRoutes.weeklySlots>;

export interface WeeklySlotsRead {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<WeeklySlotsResponse>;
  staleTime: number;
}
