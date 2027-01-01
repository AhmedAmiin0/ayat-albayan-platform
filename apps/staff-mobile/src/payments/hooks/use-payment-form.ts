import { earlierWords } from '@ab/client-core';
import {
  countsForMoney,
  dueOf,
  parseAmount,
  type PaymentView,
  type SubscriptionView,
} from '@ab/money';
import { money, t, useNow } from '@ab/mobile-kit';
import { useState } from 'react';
import { paymentErrorText } from '@/core/lib/money/payment-errors';
import { checkDraft, emptyDraft, type PaymentDraft } from '@/payments/lib/payment-form';
import { type ReadState, waitsFor } from '@/payments/lib/read-state';
import { useRecordPayment } from './record-payment';
import { useCloseFinished } from './use-close-finished';
import { usePaymentFiles } from './use-payment-files';

type Booked = Pick<PaymentView, 'amount' | 'currency'>;

interface PaymentFormOptions {
  studentId: string;
  sub: SubscriptionView;
  read: ReadState;
  onHold: (subscriptionId: string) => void;
  before: Booked | undefined;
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
  if (offline && !earlier) return t.mobileFinance.offline;
  if (cancelled) return t.payments.error.subscription_cancelled;
  if (error) return paymentErrorText(error);
  return unread ? t.common.loadFailed : undefined;
}

interface Found {
  earlier?: Booked;
  before: Booked | undefined;
  /** The package as it was read after that; undefined until then. */
  now: SubscriptionView | undefined;
  /** The earlier amount is the one that was entered. */
  same: boolean;
}

/** What an earlier try booked, or only how much more is paid since one without an answer. */
function earlierText({ earlier, before, now, same }: Found): string | undefined {
  const rest = now && money(dueOf(now, now.paid), now.currency);
  const amountOf = ({ amount, currency }: Booked) => money(amount, currency);
  if (earlier) return earlierWords(t.payments, { amount: amountOf(earlier), rest, same });
  return before && t.payments.paidMoreSince.replace('{amount}', amountOf(before));
}

export function usePaymentForm(options: PaymentFormOptions) {
  const { studentId, sub, read, before, onHold, onDone } = options;
  const now = useNow();
  const [draft, setDraft] = useState<PaymentDraft>(emptyDraft);
  const [tried, setTried] = useState(false);
  const typed = parseAmount(draft.amountText);
  // The next payment is typed on purpose: a second press of the same amount would book too much.
  const onEarlier = () => setDraft((d) => ({ ...d, amountText: '' }));
  const pay = useRecordPayment({ studentId, sub, typed, onEarlier });
  const { saving, known, error, earlier, finished } = pay;
  useCloseFinished(finished, onDone);
  const { unread, reading } = waitsFor(read, known);
  const check = checkDraft(draft, { sub, now });
  const cancelled = !countsForMoney(sub);
  const edit = (next: (draft: PaymentDraft) => PaymentDraft) => {
    onHold(sub.id);
    setDraft(next);
  };
  const files = usePaymentFiles({ subscriptionId: sub.id, edit });
  return {
    now,
    draft,
    errors: tried ? check.errors : {},
    edit,
    ...files,
    set: (patch: Partial<PaymentDraft>) => edit((d) => ({ ...d, ...patch })),
    submit: () => {
      setTried(true);
      if (check.input) pay.send(check.input);
    },
    saving,
    sending: pay.sending,
    closed: finished || cancelled,
    reading,
    unread,
    earlier: earlierText({
      earlier,
      before: known ? undefined : before,
      now: read === 'current' ? sub : undefined,
      same: pay.mayBeThis,
    }),
    problem: problemOf({
      offline: read === 'offline' && unread,
      unread,
      cancelled,
      error,
      earlier,
    }),
  };
}
