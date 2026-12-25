import type { SubscriptionPricing } from '@ab/money';
import type { SubscriptionQuote } from '@ab/shared';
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

/**
 * What a quote asks for: the student at once, the inputs once they rest (one object per form).
 * null without a student or while no length is chosen: nothing is priced.
 */
export function useQuoteBody(
  studentId: string,
  pricing: SubscriptionPricing | null,
): SubscriptionQuote | null {
  const settled = useDebounced(pricing, 300);
  return studentId && pricing && settled ? { studentId, pricing: settled } : null;
}

/** One query per student and inputs. */
export function useSubscriptionQuote(studentId: string, pricing: SubscriptionPricing | null) {
  const body = useQuoteBody(studentId, pricing);
  return useQuery({
    queryKey: moneyKeys.quote(studentId, body?.pricing),
    queryFn: body ? () => quoteSubscription(body) : skipToken,
  });
}
