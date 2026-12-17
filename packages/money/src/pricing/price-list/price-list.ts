import { PACKAGE_IDS, PRICING_DURATIONS, WEEKLY } from '../catalog';
import { quote } from '../quote';
import type { PriceList } from './price-list.schemas';
import type { PriceListOptions } from './price-list.types';

/**
 * The whole price list of one country (docs/08 §3b). Every entry is quote() for that package, so
 * a list price always equals the single quote for the same country, students, discount and
 * rounding.
 */
export function priceList(o: PriceListOptions): PriceList {
  const weekly = quote({ ...o, tier: WEEKLY.id, duration: o.table.weekly.duration });
  return {
    country: weekly.country,
    currency: weekly.currency,
    students: o.students,
    discount: o.discount,
    groups: PRICING_DURATIONS.map((duration) => ({
      duration,
      packages: PACKAGE_IDS.map((tier) => quote({ ...o, tier, duration })),
    })),
    weekly,
  };
}
