import type { Json, TablesInsert } from '@ab/db';
import {
  TIER_PACKAGE_SIZE,
  type PackageId,
  type QuoteResponse,
  type SubscriptionCreate,
} from '@ab/money';
import { pricingTier } from '@/modules/finance/subscriptions/pricing-part';

/** A custom price keeps the quote in price_source; commission runs on `price`. */
function priced(quote: QuoteResponse, customPrice: number | undefined) {
  const quoted = quote.afterDiscount;
  const source = customPrice === undefined ? quote : { ...quote, source: 'custom', quoted };
  const price_source = source as unknown as NonNullable<Json>;
  return { price: customPrice ?? quoted, price_source };
}

const fxOf = (quote: QuoteResponse) => ({
  fx_rate: quote.fx?.rate ?? null,
  fx_date: quote.fx?.date ?? null,
});

const optionalsOf = (input: SubscriptionCreate) => ({
  renews_on: input.renewsOn ?? null,
  notes: input.notes ?? null,
});

function packageSize(input: SubscriptionCreate): (typeof TIER_PACKAGE_SIZE)[PackageId] | null {
  const tier = pricingTier(input.pricing);
  return tier === null ? null : TIER_PACKAGE_SIZE[tier];
}

/** S2 step 3 (R-SUB-01, docs/08 §4): a new package starts unpaid; recompute sets status. */
export function subscriptionRow(
  input: SubscriptionCreate,
  quote: QuoteResponse,
  actorId: string,
): TablesInsert<'subscriptions'> {
  return {
    student_id: input.studentId,
    package: packageSize(input),
    duration: quote.duration,
    lessons_total: quote.lessons,
    lessons_used_before: input.lessonsUsedBefore ?? 0,
    ...priced(quote, input.customPrice),
    currency: quote.currency,
    ...fxOf(quote),
    starts_on: input.startsOn,
    status: 'unpaid',
    ...optionalsOf(input),
    created_by: actorId,
    client_request_id: input.clientRequestId,
  };
}
