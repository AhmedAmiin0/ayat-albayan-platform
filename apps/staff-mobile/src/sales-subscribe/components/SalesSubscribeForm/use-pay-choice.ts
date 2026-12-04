import type { SalesPayMethod as PayMethod } from '@ab/shared';
import { useState } from 'react';
import { useCustomPrice } from '@/subscribe';
import { submitLabel } from '@/sales-subscribe/lib/submit-label';
import { salesCancelUnpaid } from '@/sales-subscribe/lib/open-package-actions';
import { bankChoice, linkChoice } from './pay-choices';
import { useLinkPay } from '@/sales-subscribe/payment-link/use-link-pay';
import { useStripeOn } from '@/sales-subscribe/payment-link/use-stripe';
import type {
  useSalesCreateSubscription,
  useSalesQuote,
} from '@/sales-subscribe/hooks/use-sales-subscribe';

interface PayChoiceInput {
  phone: string;
  studentId: string;
  pricing: Parameters<typeof useLinkPay>[0]['pricing'];
  quote: ReturnType<typeof useSalesQuote>;
  save: ReturnType<typeof useSalesCreateSubscription>;
  /** Online payment is for her own children only. */
  ownChild: boolean;
  /** The bank-transfer quote is in for a picked child. */
  bankReady: boolean;
}

/** Bank transfer or (a Stripe build only) a payment link, and what each one shows. */
export function usePayChoice(input: PayChoiceInput) {
  const { phone, studentId, pricing, quote, save, ownChild } = input;
  const stripe = useStripeOn();
  const canOnline = stripe && ownChild;
  const [method, setMethod] = useState<PayMethod>('bank');
  const online = canOnline && method === 'online';
  const pay = useLinkPay({ studentId: online ? studentId : '', pricing, phone });
  // The custom amount sets the bank-transfer package price; the link has its own.
  const custom = useCustomPrice(quote.data);
  const chosen = online
    ? linkChoice({ pay })
    : bankChoice({ save, custom, ready: input.bankReady });
  return {
    ...chosen,
    canOnline,
    method,
    setMethod,
    online,
    pay,
    custom,
    cancelUnpaid: salesCancelUnpaid(phone, chosen.reset),
    label: submitLabel(online, chosen.busy),
  };
}
