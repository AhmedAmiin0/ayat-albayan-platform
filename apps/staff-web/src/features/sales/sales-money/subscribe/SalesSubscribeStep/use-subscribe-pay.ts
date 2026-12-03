import type { PaymentLinkView, SalesPayMethod as PayMethod } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useStripeFeature } from '@/features/sales/payment-links';
import { refreshAfterSalesWrite } from '@/features/sales/sales-money/api';
import { useLinkPay } from '@/features/sales/sales-money/payment-link/use-link-pay';
import type { SubscribePayOpts } from './SalesSubscribeStep.types';
import { canPayOnline } from './subscribe-view';

/** The pay method: bank transfer, or a card link for her own child when card payments are on. */
export function useSubscribePay({ students, studentId, pricing, onLinked }: SubscribePayOpts) {
  const queryClient = useQueryClient();
  const child = students.find((s) => s.id === studentId);
  const canOnline = canPayOnline(useStripeFeature(), child);
  const [method, setMethod] = useState<PayMethod>('bank');
  const online = canOnline && method === 'online';
  const linked = async (link: PaymentLinkView) => {
    await refreshAfterSalesWrite(queryClient);
    onLinked(link);
  };
  const pay = useLinkPay({ studentId: online ? studentId : '', pricing, onCreated: linked });
  return { child, canOnline, method, setMethod, online, pay };
}
