import {
  CUSTOM_COUNT_DEFAULT,
  CUSTOM_COUNT_MAX,
  CUSTOM_COUNT_MIN,
  DEFAULT_DURATION,
  durationAfterSwitch,
  lessonsOf,
  pricedPackage,
  tierDuration,
  type PackageId,
  type SiteCountry,
  type SubscriptionPricing,
  type WeeklyDuration,
} from '@ab/money';
import { localDateIn } from '@ab/time';

// The create dialog's calculator inputs (R-SUB-01). Only inputs: the price comes from the API.

export interface PricingForm {
  pkg: PackageId | 'custom';
  count: number;
  /**
   * 90 only with weekly: PricingFields resets it on a package change.
   * null = not chosen: the last package had a length that is not sold.
   */
  duration: WeeklyDuration | null;
  discount: number;
  /** '' = the guardian's country (the API's default). */
  country: SiteCountry | '';
}

export const INITIAL_PRICING: PricingForm = {
  pkg: 'standard',
  count: CUSTOM_COUNT_DEFAULT,
  duration: DEFAULT_DURATION,
  discount: 0,
  country: '',
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(n) || min));

/**
 * A new package with a length it is sold at: weekly opens on 90 (docs/08 §2). A length not chosen
 * yet stays open until a person picks one.
 */
export const packageChange = (pkg: PricingForm['pkg'], duration: WeeklyDuration | null) => ({
  pkg,
  duration: duration === null ? null : durationAfterSwitch({ to: pkg, duration }),
});

const customCount = (f: PricingForm) => clamp(f.count, CUSTOM_COUNT_MIN, CUSTOM_COUNT_MAX);

/**
 * The `pricing` body of POST /subscriptions(/quote): exactly one of tier / count.
 * null while no length is chosen: nothing to quote or save.
 */
export function pricingBody(f: PricingForm): SubscriptionPricing | null {
  if (f.duration === null) return null;
  const common = {
    discount: Math.min(100, Math.max(0, f.discount || 0)),
    ...(f.country ? { country: f.country } : {}),
  };
  return f.pkg === 'custom'
    ? { ...common, count: customCount(f), duration: tierDuration(f.duration) }
    : { ...common, ...pricedPackage(f.pkg, f.duration) };
}

/** The package's lessons from the calculator inputs (no quote needed): the tier's, or the custom count. */
export function pricingLessons(f: PricingForm): number {
  return f.pkg === 'custom' ? customCount(f) : lessonsOf(f.pkg);
}

/** Today as a local YYYY-MM-DD in `tz` (the package's first day, in the student's tz). */
export function todayIn(tz: string, now: Date): string {
  return localDateIn(now, tz);
}
