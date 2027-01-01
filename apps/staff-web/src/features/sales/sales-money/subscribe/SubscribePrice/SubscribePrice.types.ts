import type { SubscriptionQuote } from '@ab/shared';
import type { Bind } from '@/features/sales/sales-money/api';
import type { LinkPay } from '@/features/sales/sales-money/payment-link/use-link-pay';

export interface SubscribePriceProps {
  /** null: no student or no length chosen yet, so there is no price to show. */
  chosen: SubscriptionQuote | null;
  online: boolean;
  pay: LinkPay;
  bind?: Bind | undefined;
}
