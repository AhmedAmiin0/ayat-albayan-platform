import { OnlinePayFields } from '@/features/sales/sales-money/payment-link/OnlinePayFields';
import { SalesQuotePreview } from '@/features/sales/sales-money/subscribe/SalesQuotePreview';
import type { SubscribePriceProps } from './SubscribePrice.types';

/** The chosen package's price: the card link's fields, or the transfer's quote. */
export function SubscribePrice({ chosen, online, pay, bind }: SubscribePriceProps) {
  if (!chosen) return null;
  if (online) return <OnlinePayFields pay={pay} />;
  return <SalesQuotePreview {...chosen} bind={bind} />;
}
