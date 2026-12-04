import { CustomPriceField } from '@/subscribe';
import { SalesPriceSection } from '@/sales-subscribe/components/SalesPriceSection';
import { OnlinePrice } from '@/sales-subscribe/payment-link/OnlinePrice';
import type { FormPartProps } from '@/sales-subscribe/components/SalesSubscribeForm/SalesSubscribeForm.types';

/** A payment link shows its own price; a bank transfer the quote and its custom amount. */
export function PriceBlock({ form: f }: FormPartProps) {
  if (f.payment.online) return <OnlinePrice pay={f.payment.pay} />;
  return (
    <>
      <SalesPriceSection quote={f.quote} />
      <CustomPriceField price={f.payment.custom} />
    </>
  );
}
