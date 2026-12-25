import { bookedOtherwise, type FollowedSave } from '@ab/client-core';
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

type Sent = Pick<FollowedSave<PaymentInput, PaymentView>, 'asked' | 'input' | 'mark'>;

/** The package with an earlier payment, which the sum that it was entered on may count already. */
function withPayment({ input: { sub }, mark }: Sent, booked: PaymentView): SubscriptionView {
  if (sub.paid !== mark.standing) return sub;
  return { ...sub, paid: netPaid([{ kind: 'payment', amount: sub.paid }, booked]) };
}

const isEarlier = ({ asked, input }: Sent, booked: PaymentView): boolean =>
  !asked || bookedOtherwise(input, booked);

/** What an earlier try booked, when that is not what the form asks. */
const earlierOf = (last: FollowedSave<PaymentInput, PaymentView> | undefined) =>
  last?.answer && isEarlier(last, last.answer) ? last.answer : null;

export function useRecordPaymentDialog(props: RecordPaymentDialogProps) {
  const { subscription, invoiceId, kind = 'payment', onClose, onSaved } = props;
  const maxBytes = useUploadMaxBytes();
  const [student, setStudent] = useState<StudentLabel | null>(props.student ?? null);
  const [picked, setPicked] = useState<SubscriptionView | null>(subscription ?? null);
  const [problems, setProblems] = useState(NO_PROBLEMS);
  const { values, ...entry } = usePaymentEntry(subscription, kind);
  const save = useRecordPayment({ sub: picked, kind }, (booked, _input, sent) => {
    if (isEarlier(sent, booked)) setPicked(withPayment(sent, booked));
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
