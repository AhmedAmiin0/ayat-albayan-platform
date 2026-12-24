import type { SubscriptionPricing } from '@ab/money';
import { skipToken, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useDebounced } from '@/features/finance/pricing';
import { moneyKeys } from '@/features/finance/keys';
import { quoteSubscription } from '@/features/finance/subscriptions/api';
import { pricingBody, type PricingForm } from './pricing-form';

/**
 * pricingBody(form), one object per form: a debounce (useDebounced) settles on this very object,
 * so the form's own renders (typing a note, a price) never restart the quote.
 */
export function usePricingBody(form: PricingForm): SubscriptionPricing | null {
  const [held, setHeld] = useState(() => ({ form, pricing: pricingBody(form) }));
  if (held.form !== form) setHeld({ form, pricing: pricingBody(form) });
  return held.form === form ? held.pricing : pricingBody(form);
}

/** Debounced; one query per student and inputs; none without a student or a length chosen. */
export function useSubscriptionQuote(studentId: string, pricing: SubscriptionPricing | null) {
  const settled = useDebounced(pricing, 300);
  const asked = pricing && settled;
  return useQuery({
    queryKey: moneyKeys.quote(studentId, asked),
    queryFn:
      studentId && asked ? () => quoteSubscription({ studentId, pricing: asked }) : skipToken,
  });
}
