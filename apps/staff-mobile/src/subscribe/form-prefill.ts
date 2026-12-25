import {
  CUSTOM_COUNT_MAX,
  CUSTOM_COUNT_MIN,
  DISCOUNT_MAX,
  defaultDurationOf,
  lessonsOf,
  openingDuration,
  PACKAGE_IDS,
  SITE_COUNTRIES,
  type RenewalPricing,
  type WeeklyDuration,
} from '@ab/money';
import type { PlanChoice } from '@/finance/pricing/selection';
import { INITIAL_FORM, type SubscribeForm } from './subscribe-form';

// The subscribe screen's route params → its first form (R-SUB-01). Route params are untrusted
// strings: each one is validated and an unusable value keeps the default. Pure.

export type FormPrefill = Partial<
  Record<'pkg' | 'plan' | 'count' | 'minutes' | 'discount' | 'country', string>
>;

const PLANS: readonly PlanChoice[] = [...PACKAGE_IDS, 'custom'];

function planOf(p: FormPrefill): PlanChoice | undefined {
  return (
    PLANS.find((id) => id === p.plan) ?? PACKAGE_IDS.find((id) => String(lessonsOf(id)) === p.pkg)
  );
}

/** A whole lesson count within the custom range. */
function countOf(text: string | undefined): number | undefined {
  const n = Number(text);
  return text && Number.isInteger(n) && n >= CUSTOM_COUNT_MIN && n <= CUSTOM_COUNT_MAX
    ? n
    : undefined;
}

/** 0–100 (decimals allowed), as the field's text. */
function discountOf(text: string | undefined): string | undefined {
  const n = Number(text);
  return text && Number.isFinite(n) && n >= 0 && n <= DISCOUNT_MAX ? String(n) : undefined;
}

const pillOf = (minutes: WeeklyDuration | null) => (minutes === null ? null : (`${minutes}` as const));

/** The plan's usual length, unless the route names one; one that is not sold stays open. */
const durationOf = (plan: PlanChoice, minutes: string | undefined) =>
  pillOf(minutes ? openingDuration(plan, Number(minutes)) : defaultDurationOf(plan));

/** The form a route opens with: the defaults, overridden by every valid param. */
export function formFrom(p: FormPrefill): SubscribeForm {
  const plan = planOf(p) ?? INITIAL_FORM.plan;
  const count = countOf(p.count);
  const discount = discountOf(p.discount);
  const country = SITE_COUNTRIES.find((c) => c === p.country);
  return {
    ...INITIAL_FORM,
    plan,
    ...(count === undefined ? {} : { count }),
    duration: durationOf(plan, p.minutes),
    ...(discount === undefined ? {} : { discount }),
    ...(country ? { country } : {}),
  };
}

/** A renewal's calculator inputs (renewalPricing, e.g. GET /sales/money/family `renewal`) as the form. */
export function renewalForm(p: RenewalPricing): SubscribeForm {
  const discount = String(p.discount);
  const country = p.country || 'guardian';
  return { plan: p.pkg, count: p.count, duration: pillOf(p.duration), discount, country };
}
