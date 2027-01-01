import type { AskedPackage } from '@ab/client-core/money-save';
import type { SubscriptionPricing } from '@ab/money';
import { expectedPricePart } from './price-changed';

type Start = Pick<AskedPackage, 'startsOn' | 'lessonsUsedBefore'>;

interface Entered<TStart> {
  pricing: SubscriptionPricing | null;
  /** The first day, with the lessons used before it. */
  start: TStart | null;
  custom: { customPrice?: number } | null;
  /** The quoted price on screen. */
  shown: number | undefined;
}

/** The package that a form's fields ask for, or null while one of them is not filled in. */
export const askedPackage = <TStart extends Start>({
  pricing,
  start,
  custom,
  shown,
}: Entered<TStart>) =>
  pricing && start && custom
    ? { pricing, ...start, ...custom, ...expectedPricePart(custom, shown) }
    : null;
