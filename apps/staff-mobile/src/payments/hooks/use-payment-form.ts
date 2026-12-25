import { bookedOtherwise } from '@ab/client-core';
import { countsForMoney, type PaymentView, type SubscriptionView } from '@ab/money';
import { money, t, useNow } from '@ab/mobile-kit';
import { useState } from 'react';
import { paymentErrorText } from '@/core/lib/money/payment-errors';
import { checkDraft, emptyDraft, type PaymentDraft } from '@/payments/lib/payment-form';
import { useCloseInFront } from './use-close-in-front';
import { useRecordPayment } from './use-record-payment';

interface PaymentFormOptions {
  studentId: string;
  sub: SubscriptionView;
  offline: boolean;
  onHold: (subscriptionId: string) => void;
  onDone: () => void;
}

interface FormState {
  offline: boolean;
  cancelled: boolean;
  error: Error | null;
}

/** The line above the button; a cancelled package says so, not «try again». */
function problemOf({ offline, cancelled, error }: FormState): string | undefined {
  if (offline) return t.payments.mobile.offline;
  if (cancelled) return t.payments.error.subscription_cancelled;
  return error ? paymentErrorText(error) : undefined;
}

const earlierText = ({ amount, currency }: PaymentView): string =>
  t.payments.bookedEarlier.replace('{amount}', money(amount, currency));

export function usePaymentForm({ studentId, sub, offline, onHold, onDone }: PaymentFormOptions) {
  const now = useNow();
  const [draft, setDraft] = useState<PaymentDraft>(emptyDraft);
  const [tried, setTried] = useState(false);
  const [finished, setFinished] = useState(false);
  /** The answer named an earlier try with another amount: what is entered now is not booked. */
  const [earlier, setEarlier] = useState<PaymentView>();
  const record = useRecordPayment(studentId, (payment, input) => {
    if (bookedOtherwise(input, payment)) setEarlier(payment);
    else setFinished(true);
  });
  useCloseInFront(finished, onDone);
  const check = checkDraft(draft, { sub, now });
  const cancelled = !countsForMoney(sub);
  const edit = (next: (draft: PaymentDraft) => PaymentDraft) => {
    onHold(sub.id);
    setDraft(next);
  };
  return {
    now,
    draft,
    errors: tried ? check.errors : {},
    edit,
    set: (patch: Partial<PaymentDraft>) => edit((d) => ({ ...d, ...patch })),
    /** What the last save came to was about the package it was for. */
    pick: (subscriptionId: string) => {
      if (record.isError) record.reset();
      setEarlier(undefined);
      onHold(subscriptionId);
    },
    submit: () => {
      setTried(true);
      if (!check.input) return;
      setEarlier(undefined);
      record.mutate(check.input);
    },
    saving: record.isPending,
    closed: finished || cancelled,
    earlier: earlier && earlierText(earlier),
    problem: problemOf({ offline, cancelled, error: record.error }),
  };
}
