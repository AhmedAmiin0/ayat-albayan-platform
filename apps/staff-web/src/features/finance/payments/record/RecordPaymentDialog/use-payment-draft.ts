import type { PaymentKind } from '@ab/catalog';
import { useState } from 'react';
import type { SubscriptionView } from '@/features/finance/subscriptions';
import { paidAtDay } from '@/features/finance/payments/record/pay-day';
import type { PaymentForm } from '@/features/finance/payments/record/PaymentFields';
import { defaultAmount } from './record-payment.helpers';

const isOtherMethod = (patch: Partial<PaymentForm>) =>
  Boolean(patch.method) && patch.method !== 'bank';

/** The picked package, the form, its currency and the bank attachments. */
export function usePaymentDraft(subscription: SubscriptionView | undefined, kind: PaymentKind) {
  const [picked, setPicked] = useState<SubscriptionView | null>(subscription ?? null);
  const [form, setForm] = useState<PaymentForm>({
    amount: subscription ? defaultAmount(subscription, kind) : '',
    method: 'bank',
    day: paidAtDay(),
    note: '',
  });
  const [currency, setCurrency] = useState(subscription?.currency ?? '');
  const [attachments, setAttachments] = useState<File[]>([]);
  const pick = (s: SubscriptionView | null) => {
    setPicked(s);
    if (!s) return;
    setForm((f) => ({ ...f, amount: defaultAmount(s, kind) }));
    setCurrency(s.currency);
  };
  const setFields = (patch: Partial<PaymentForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    if (isOtherMethod(patch)) setAttachments([]);
  };
  return { picked, pick, form, setFields, currency, setCurrency, attachments, setAttachments };
}
