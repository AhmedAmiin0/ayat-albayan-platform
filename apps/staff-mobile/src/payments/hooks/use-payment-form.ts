import { countsForMoney, type PaymentView, type SubscriptionView } from '@ab/money';
import { money, t, useNow } from '@ab/mobile-kit';
import { useState } from 'react';
import { paymentErrorText } from '@/core/lib/money/payment-errors';
import { checkDraft, emptyDraft, type PaymentDraft } from '@/payments/lib/payment-form';
import { type ReadState, waitsFor } from '@/payments/lib/read-state';
import { useRecordPayment } from './record-payment';
import { useCloseFinished } from './use-close-finished';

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

const earlierText = ({ amount, currency }: PaymentView): string =>
  t.payments.bookedEarlier.replace('{amount}', money(amount, currency));

export function usePaymentForm({ studentId, sub, read, onHold, onDone }: PaymentFormOptions) {
  const now = useNow();
  const [draft, setDraft] = useState<PaymentDraft>(emptyDraft);
  const [tried, setTried] = useState(false);
  const { send, saving, known, error, earlier, finished } = useRecordPayment({ studentId, sub });
  useCloseFinished(finished, onDone);
  const { unread, reading } = waitsFor(read, known);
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
      if (check.input) send(check.input);
    },
    saving,
    closed: finished || cancelled,
    reading,
    unread,
    earlier: earlier && earlierText(earlier),
    problem: problemOf({
      offline: read === 'offline' && unread,
      unread,
      cancelled,
      error,
      earlier,
    }),
  };
}
