import type { PaymentMethod } from '@ab/catalog';
import { useNow } from '@ab/mobile-kit';
import { useState } from 'react';
import { paymentFailure } from '@/core/lib/money/payment-errors';
import { useRecordPayment } from '@/payments/hooks/use-record-payment';
import {
  checkDraft,
  chosenPackage,
  emptyDraft,
  type PaymentDraft,
  withMethod,
} from '@/payments/lib/payment-form';
import type { PaymentFormProps } from './PaymentForm.types';

export function usePaymentForm({ studentId, balance, offline, onDone }: PaymentFormProps) {
  const now = useNow();
  const record = useRecordPayment(studentId);
  const [draft, setDraft] = useState<PaymentDraft>(emptyDraft);
  const [tried, setTried] = useState(false);
  const sub = chosenPackage(balance, draft.subscriptionId);
  if (!sub) return null;
  const check = checkDraft(draft, { sub, now });
  const set = (patch: Partial<PaymentDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const pickMethod = (method: PaymentMethod | '') => {
    if (method) setDraft((d) => withMethod(d, method));
  };
  const submit = () => {
    setTried(true);
    if (check.input) record.mutate(check.input, { onSuccess: onDone });
  };
  const errors = tried ? check.errors : {};
  const failure = paymentFailure(offline, record);
  return { now, record, draft, sub, errors, set, pickMethod, submit, failure };
}
