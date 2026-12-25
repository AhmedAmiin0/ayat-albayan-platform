import type { SubscriptionPricing } from '@ab/money';
import { skipToken, useQuery } from '@tanstack/react-query';
import { useDebounced } from '@/features/finance/pricing';
import { useCustomPrice } from '@/features/finance/subscriptions';
import { quoteSalesSubscription, type Bind } from '@/features/sales/sales-money/api';
import { salesMoneyKeys } from '@/features/sales/keys';

interface Opts {
  /** Empty means no quote asked (no student yet, or online payment, which has its own). */
  studentId: string;
  /** One object per form (usePricingBody): the debounce settles on it; null = no length chosen. */
  pricing: SubscriptionPricing | null;
  bind?: Bind | undefined;
}

/** POST /sales/subscriptions/quote (debounced): one query per student and inputs, shared. */
export function useSalesQuote({ studentId, pricing, bind }: Opts) {
  const settled = useDebounced(pricing, 300);
  const asked = pricing && settled;
  return useQuery({
    queryKey: salesMoneyKeys.quote(studentId, asked),
    queryFn:
      studentId && asked
        ? () => quoteSalesSubscription({ studentId, pricing: asked, ...bind })
        : skipToken,
  });
}

export function useSalesCustomPrice(opts: Opts) {
  const quote = useSalesQuote(opts).data;
  return useCustomPrice({ quote, active: opts.studentId !== '' });
}
