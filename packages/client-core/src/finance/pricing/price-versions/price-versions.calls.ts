import { priceListRoutes, pricingRoutes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { PriceVersionsCalls } from './price-versions.types';

export function priceVersionsCalls(call: Call): PriceVersionsCalls {
  return {
    publish: (body) => call({ route: priceListRoutes.publish, body }),
    changePlan: ({ studentId, priceListId }) =>
      call({ route: priceListRoutes.changePlan, params: { studentId }, body: { priceListId } }),
  };
}

/** What a publish or a plan change makes stale: the versions, the plans and every price read. */
export const PRICE_CHANGE_KEYS: readonly (readonly string[])[] = [
  priceListRoutes.versions.key.all,
  priceListRoutes.studentPlan.key.all,
  pricingRoutes.catalog.key.all,
  pricingRoutes.quote.key.all,
  pricingRoutes.list.key.all,
];
