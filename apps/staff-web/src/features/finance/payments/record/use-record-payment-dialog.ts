import { bookedOtherwise, type SentSave } from '@ab/client-core';
import { netPaid, parseAmount, type PaymentView } from '@ab/money';
import type { StudentLabel } from '@ab/shared';
import { useId, useState, type SubmitEvent } from 'react';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { receiptProblem } from '@/features/finance/payments/attachments/ReceiptField';
import type { SubscriptionView } from '@/features/finance/subscriptions';
import { dueIn } from './payment-texts';
import type {
  EntryProblems,
  PaymentInput,
  RecordPaymentDialogProps,
} from './RecordPaymentDialog.types';
import { usePaymentEntry } from './use-payment-entry';
import { useRecordPayment } from './use-record-payment';

const noop = () => undefined;
const NO_PROBLEMS: EntryProblems = { amount: null, receipt: null };

function amountProblem(text: string): string | null {
  if (parseAmount(text) !== null) return null;
  return text.trim() ? t.payments.mobile.amountInvalid : t.common.required;
}

const withPayment = (sub: SubscriptionView, booked: PaymentView): SubscriptionView => ({
  ...sub,
  paid: netPaid([{ kind: 'payment', amount: sub.paid }, booked]),
});

/** What an earlier try booked, when the save asked for another amount. */
const earlierOf = (last: SentSave<PaymentInput, PaymentView> | undefined): PaymentView | null =>
  last?.answer && bookedOtherwise(last.input, last.answer) ? last.answer : null;

export function useRecordPaymentDialog(props: RecordPaymentDialogProps) {
  const { subscription, invoiceId, kind = 'payment', onClose, onSaved } = props;
  const maxBytes = useUploadMaxBytes();
  const [student, setStudent] = useState<StudentLabel | null>(props.student ?? null);
  const [picked, setPicked] = useState<SubscriptionView | null>(subscription ?? null);
  const [problems, setProblems] = useState(NO_PROBLEMS);
  const { values, ...entry } = usePaymentEntry(subscription, kind);
  const save = useRecordPayment({ sub: picked, kind }, (booked, sent) => {
    if (bookedOtherwise(sent, booked)) setPicked(withPayment(sent.sub, booked));
    else onSaved();
  });
  return {
    ...entry,
    ...values,
    formId: useId(),
    kind,
    maxBytes,
    student,
    setStudent,
    picked,
    problems,
    saving: save.saving,
    earlier: earlierOf(save.last),
    error: save.error,
    due: dueIn(picked, { kind, currency: values.currency }),
    // Left under way, it could not say what the answer was: a refusal, or another amount booked.
    close: save.saving ? noop : onClose,
    pick: (sub: SubscriptionView | null) => {
      setPicked(sub);
      if (sub) entry.startWith(sub);
    },
    submit: (e: SubmitEvent) => {
      e.preventDefault();
      const bad = receiptProblem(values.file, maxBytes);
      const amount = parseAmount(values.form.amount);
      const receipt = bad && t.payments.error[bad];
      setProblems({ amount: amountProblem(values.form.amount), receipt });
      if (bad || amount === null || !picked) return;
      save.send({ sub: picked, ...values, amount, invoiceId });
    },
  };
}
