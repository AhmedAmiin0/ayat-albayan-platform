import type { SubscriptionPricing } from '@ab/money';
import { skipToken, useQuery } from '@tanstack/react-query';
import { useQuoteBody } from '@/features/finance/subscriptions';
import { paymentLinkKeys } from '@/features/sales/keys';
import { quotePaymentLink } from '@/features/sales/payment-links';

/** The link's price, and the body it prices: null until that is the form's own package. */
export function useLinkQuote(studentId: string, pricing: SubscriptionPricing | null) {
  const body = useQuoteBody(studentId, pricing);
  const asked = body?.pricing;
  const quote = useQuery({
    queryKey: paymentLinkKeys.quote(studentId, asked),
    queryFn: body ? () => quotePaymentLink(body) : skipToken,
  });
  const current = quote.data && !quote.isFetching && asked === pricing;
  return { quote, priced: current ? body : null };
}
