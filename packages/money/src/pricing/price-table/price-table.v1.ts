import { MONTHLY, TIERS, WEEKLY } from '../catalog';
import type { PriceTable } from './price-table.schemas';

/** Version 1 of price_lists, the seed migration's data: old students stay priced by it. */
export const PRICE_TABLE_V1: PriceTable = {
  tiers: [
    { ...TIERS[0], base: { ...TIERS[0].base } },
    { ...TIERS[1], base: { ...TIERS[1].base } },
    { ...TIERS[2], base: { ...TIERS[2].base } },
    { ...TIERS[3], base: { ...TIERS[3].base } },
  ],
  weekly: { lessons: WEEKLY.lessons, duration: WEEKLY.duration, base: { ...WEEKLY.base } },
  monthly: { lessons: MONTHLY.lessons, base: { ...MONTHLY.base } },
};
