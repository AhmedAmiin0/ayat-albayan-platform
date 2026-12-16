import type { PriceTable, PricingDuration } from '@ab/money';
import { apiErrorCode } from '../../../core/http';
import type { PriceCell, PriceChange } from './price-versions.types';

/** A change beyond this share of the old price is likely a typo (1350 for 135). */
const BIG_SHARE = 0.3;
const MINUTES: readonly PricingDuration[] = [30, 45, 60];

/** Every priced cell of a table in site order; only weekly has a 90-minute price. */
function cells(t: PriceTable): PriceCell[] {
  const tiers = t.tiers.flatMap((tier) =>
    MINUTES.map((minutes) => ({ pkg: tier.id, minutes, price: tier.base[minutes] })),
  );
  const weekly = ([...MINUTES, 90] as const).map((minutes) => ({
    pkg: 'weekly' as const,
    minutes,
    price: t.weekly.base[minutes],
  }));
  const monthly = MINUTES.map((minutes) => ({
    pkg: 'monthly' as const,
    minutes,
    price: t.monthly.base[minutes],
  }));
  return [...tiers, ...weekly, ...monthly];
}

const isBig = (from: number, to: number): boolean => Math.abs(to - from) / from > BIG_SHARE;

/** The prices a new version changes, old → new, so the admin sees them before publishing. */
export function priceChanges(before: PriceTable, after: PriceTable): PriceChange[] {
  const next = cells(after);
  return cells(before).flatMap((cell, i) => {
    const to = next[i]?.price ?? cell.price;
    const change = { pkg: cell.pkg, minutes: cell.minutes, from: cell.price, to };
    return to === cell.price ? [] : [{ ...change, big: isBig(cell.price, to) }];
  });
}

export const hasBigChange = (changes: readonly PriceChange[]): boolean =>
  changes.some((c) => c.big);

/** POST /price-lists 409: another version was published after the draft was copied. */
export const isStalePriceList = (error: unknown): boolean =>
  apiErrorCode(error) === 'price_list_stale';
