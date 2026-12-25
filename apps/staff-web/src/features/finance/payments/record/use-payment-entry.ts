import type { PaymentKind } from '@ab/catalog';
import { useState } from 'react';
import type { SubscriptionView } from '@/features/finance/subscriptions';
import type { PaymentForm } from './PaymentFields';
import { paidAtDay } from './pay-day';
import { defaultAmount } from './payment-texts';

/** What the admin fills in; it starts with what the package still owes. */
export function usePaymentEntry(first: SubscriptionView | undefined, kind: PaymentKind) {
  const [form, setForm] = useState<PaymentForm>(() => ({
    amount: first ? defaultAmount(first, kind) : '',
    method: 'bank',
    day: paidAtDay(),
    note: '',
  }));
  const [currency, setCurrency] = useState(first?.currency ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [attachments, setAttachments] = useState<File[]>([]);
  return {
    values: { form, currency, file, attachments },
    setFields: (patch: Partial<PaymentForm>) => {
      setForm((held) => ({ ...held, ...patch }));
      if (patch.method && patch.method !== 'bank') setAttachments([]);
    },
    setCurrency,
    setFile,
    setAttachments,
    startWith: (sub: SubscriptionView) => {
      setForm((held) => ({ ...held, amount: defaultAmount(sub, kind) }));
      setCurrency(sub.currency);
    },
  };
}
