import {
  CUSTOM_COUNT_DEFAULT,
  DEFAULT_DURATION,
  parseDiscount,
  pricedPackage,
  tierDuration,
  type SiteCountry,
  type SubscriptionPricing,
  type WeeklyDuration,
} from '@ab/money';
import { addCalendarDays } from '@ab/time';
import { apiErrorCode } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { isOffline } from '@/core/lib/money/payment-errors';
import { minutesOf } from '@/finance';
import type { PlanChoice } from '@/finance/pricing/selection';
import { localDate } from '@/today/lib/timeline';

// One student per package (R-SUB-01); pure, the API computes the price.

export interface SubscribeForm {
  /** 'guardian' = left out, so the API prices in the guardian's country (USD outside the five). */
  country: SiteCountry | 'guardian';
  /**
   * 90 only with weekly: PricingInputs resets it on a plan change (openPlanPatch).
   * null = not chosen: the last package had a length that is not sold.
   */
  duration: `${WeeklyDuration}` | null;
  plan: PlanChoice;
  /** Lessons for 'custom' only. */
  count: number;
  /** Parsed when sent; Arabic digits allowed. */
  discount: string;
}

export const INITIAL_FORM: SubscribeForm = {
  country: 'guardian',
  duration: `${DEFAULT_DURATION}`,
  plan: 'standard',
  count: CUSTOM_COUNT_DEFAULT,
  discount: '0',
};

/**
 * The `pricing` of POST /subscriptions(/quote): `tier` xor `count`; no `country` = the guardian's.
 * null while no length is chosen: nothing to quote or save.
 */
export function pricingOf(f: SubscribeForm): SubscriptionPricing | null {
  if (f.duration === null) return null;
  const common = {
    discount: parseDiscount(f.discount),
    ...(f.country === 'guardian' ? {} : { country: f.country }),
  };
  const minutes = minutesOf(f.duration);
  return f.plan === 'custom'
    ? { ...common, count: f.count, duration: tierDuration(minutes) }
    : { ...common, ...pricedPackage(f.plan, minutes) };
}

/**
 * The package's first day, picked never typed (rule 6): today and the next 6 days in the family's
 * zone; `first` (the booked first lesson's day) leads when it falls outside them.
 */
export function startDays(now: Date, tz: string, first?: string): string[] {
  const today = localDate(now, tz);
  const days = Array.from({ length: 7 }, (_, i) => addCalendarDays(today, i));
  return first && !days.includes(first) ? [first, ...days] : days;
}

// The used-lessons codes live with the package's payment words.
const messages: Record<string, string | undefined> = {
  ...t.subscriptions.error,
  ...t.packagePayment.error,
};

/**
 * What the screen says when the quote or the save failed. A save that got no answer is honest
 * about not knowing whether it was stored (the retry checks first, use-subscribe).
 */
export function subscribeErrorText(error: unknown, when: 'quote' | 'save'): string {
  if (when === 'save' && isOffline(error)) return t.subscriptions.mobile.offline;
  return messages[apiErrorCode(error) ?? ''] ?? t.common.error;
}
