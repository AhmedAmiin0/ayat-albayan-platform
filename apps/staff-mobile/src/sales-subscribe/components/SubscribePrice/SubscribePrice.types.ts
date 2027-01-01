import type { SubscriptionPricing } from '@ab/money';
import type { SalesQuoteView } from '@ab/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import type { LinkPay } from '@/sales-subscribe/payment-link/use-link-pay';
import type { useCustomPrice } from '@/subscribe';

export interface SubscribePriceProps {
  /** null: no length chosen yet, so there is no price to show. */
  pricing: SubscriptionPricing | null;
  online: boolean;
  pay: LinkPay;
  quote: UseQueryResult<SalesQuoteView>;
  /** The transfer's own amount; the link has its own. */
  custom: ReturnType<typeof useCustomPrice>;
}
