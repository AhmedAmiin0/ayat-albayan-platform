import { DISCOUNTS, PRICING_DURATIONS, SITE_COUNTRIES } from '@ab/money';
import { t, type FilterPill } from '@ab/mobile-kit';
import type { PlanChoice } from '@/finance';
import type { SubscribeForm } from '@/subscribe/subscribe-form';

const p = t.pricing;

export const COUNTRIES: readonly FilterPill<SubscribeForm['country']>[] = [
  { value: 'guardian', label: t.subscriptions.guardianCountry },
  ...SITE_COUNTRIES.map((c) => ({ value: c, label: p.countries[c] })),
];
export const DURATIONS = PRICING_DURATIONS.map((d) => {
  const value = `${d}` as const;
  return { value, label: p.durations[value] };
});
const BY_SIZE = ['weekly', 'starter', 'standard', 'premium', 'monthly', 'bulk'] as const;
export const PLANS: readonly FilterPill<PlanChoice>[] = [
  ...BY_SIZE.map((id) => ({ value: id, label: p.packages[id].sessions })),
  { value: 'custom', label: p.customLabel },
];
export const DISCOUNT_PILLS = DISCOUNTS.map((d) => {
  const value = `${d}` as const;
  return { value, label: p.discounts[value] };
});
