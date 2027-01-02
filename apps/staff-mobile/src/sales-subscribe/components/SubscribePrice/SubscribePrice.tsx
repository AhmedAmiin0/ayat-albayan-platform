import { OnlinePrice } from '@/sales-subscribe/payment-link/OnlinePrice';
import { CustomPriceField } from '@/subscribe';
import { SalesPriceSection } from '@/sales-subscribe/components/SalesPriceSection';
import type { SubscribePriceProps } from './SubscribePrice.types';

/** The chosen package's price: the card link's, or the transfer's with its own custom amount. */
export function SubscribePrice({ pricing, online, pay, quote, custom }: SubscribePriceProps) {
  if (!pricing) return null;
  if (online) return <OnlinePrice pay={pay} />;
  return (
    <>
      <SalesPriceSection quote={quote} />
      <CustomPriceField price={custom} />
    </>
  );
}
