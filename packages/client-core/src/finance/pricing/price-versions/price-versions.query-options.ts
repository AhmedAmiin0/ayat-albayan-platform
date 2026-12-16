import { priceListRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { PriceVersionsQuery, StudentPricePlanQuery } from './price-versions.types';

/** A version is never edited, so a minute is fresh enough; a publish invalidates sooner. */
const FRESH_MS = 60_000;

export const priceVersionsKeys = priceListRoutes.versions.key;
export const studentPricePlanKeys = priceListRoutes.studentPlan.key;

export function priceVersionsQueryOptions(call: Call): PriceVersionsQuery {
  return { ...routeQuery(call, priceListRoutes.versions, {}), staleTime: FRESH_MS };
}

export function studentPricePlanQueryOptions(call: Call, studentId: string): StudentPricePlanQuery {
  return { ...routeQuery(call, priceListRoutes.studentPlan, { studentId }), staleTime: FRESH_MS };
}
