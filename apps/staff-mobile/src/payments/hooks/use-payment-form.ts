import { countsForMoney, type PaymentView, type SubscriptionView } from '@ab/money';
import { money, t, useNow } from '@ab/mobile-kit';
import { useState } from 'react';
import { paymentErrorText } from '@/core/lib/money/payment-errors';
import { checkDraft, emptyDraft, type PaymentDraft } from '@/payments/lib/payment-form';
import type { ReadState } from '@/payments/lib/read-state.types';
import { useCloseFinished } from './use-close-finished';
import { useRecordPayment } from './use-record-payment';

interface PaymentFormOptions {
  studentId: string;
  sub: SubscriptionView;
  read: ReadState;
  onHold: (subscriptionId: string) => void;
  onDone: () => void;
}

interface FormState {
  offline: boolean;
  unread: boolean;
  cancelled: boolean;
  error: Error | null;
  earlier: PaymentView | undefined;
}

/** The line above the button. An answer that came leaves no doubt about what was recorded. */
function problemOf(state: FormState): string | undefined {
  const { offline, unread, cancelled, error, earlier } = state;
  if (offline && !earlier) return t.payments.mobile.offline;
  if (cancelled) return t.payments.error.subscription_cancelled;
  if (error) return paymentErrorText(error);
  return unread ? t.common.loadFailed : undefined;
}

const NO_SAVE = { open: false, error: null, earlier: undefined };

/** What the last save came to: only for the package it was sent for. `open`: not booked so far. */
function saveOf(record: ReturnType<typeof useRecordPayment>, subscriptionId: string) {
  if (record.variables?.subscriptionId !== subscriptionId) return NO_SAVE;
  const { isPending, isError, error, earlier } = record;
  return { open: isPending || isError, error, earlier };
}

/** Offline nothing goes out. Else only a new payment waits for the balance (`free`: none does). */
const waitingFor = (read: ReadState, free: boolean) => ({
  offline: read === 'offline',
  unread: read === 'offline' || (read === 'failed' && !free),
  reading: false,
});

const earlierText = ({ amount, currency }: PaymentView): string =>
  t.payments.bookedEarlier.replace('{amount}', money(amount, currency));

export function usePaymentForm({ studentId, sub, read, onHold, onDone }: PaymentFormOptions) {
  const now = useNow();
  const [draft, setDraft] = useState<PaymentDraft>(emptyDraft);
  const [tried, setTried] = useState(false);
  const [finished, setFinished] = useState(false);
  const record = useRecordPayment(studentId, () => setFinished(true));
  useCloseFinished(finished, onDone);
  const { open, error, earlier } = saveOf(record, sub.id);
  // An open save goes out again with its own id, which is booked once whatever the balance says.
  const { offline, unread, reading } = waitingFor(read, open || finished);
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
    submit: () => {
      setTried(true);
      if (check.input) record.mutate(check.input);
    },
    saving: record.isPending,
    closed: finished || cancelled,
    reading,
    unread,
    earlier: earlier && earlierText(earlier),
    problem: problemOf({ offline, unread, cancelled, error, earlier }),
  };
}
