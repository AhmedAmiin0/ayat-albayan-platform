import type { FollowedSave } from '@ab/client-core/money-save';
import { netPaid, parseAmount, type PaymentView } from '@ab/money';
import type { StudentLabel } from '@ab/shared';
import { useId, useState, type SubmitEvent } from 'react';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { receiptProblem } from '@/features/finance/payments/attachments/ReceiptField';
import type { SubscriptionView } from '@/features/finance/subscriptions';
import { dayProblem } from './pay-day';
import { dueIn, earlierText } from './payment-texts';
import { usePickedPackage } from './picked-package';
import type {
  EntryProblems,
  PaymentInput,
  RecordPaymentDialogProps,
} from './RecordPaymentDialog.types';
import { usePaymentEntry } from './use-payment-entry';
import { useRecordPayment } from './use-record-payment';

const noop = () => undefined;
const NO_PROBLEMS: EntryProblems = { amount: null, day: null, receipt: null };

function amountProblem(text: string): string | null {
  if (parseAmount(text) !== null) return null;
  return text.trim() ? t.payments.mobile.amountInvalid : t.common.required;
}

type Sent = Pick<FollowedSave<PaymentInput, PaymentView>, 'input' | 'mark'>;

/** The package with an earlier payment, which the sum that it was entered on may count already. */
function withPayment({ input: { sub }, mark }: Sent, booked: PaymentView): SubscriptionView {
  if (sub.paid !== mark.standing) return sub;
  return { ...sub, paid: netPaid([{ kind: 'payment', amount: sub.paid }, booked]) };
}

export function useRecordPaymentDialog(props: RecordPaymentDialogProps) {
  const { subscription, invoiceId, kind = 'payment', onClose, onSaved } = props;
  const maxBytes = useUploadMaxBytes();
  const [student, setStudent] = useState<StudentLabel | null>(props.student ?? null);
  const { sub, now, pick, paidEarlier } = usePickedPackage(subscription);
  const [problems, setProblems] = useState(NO_PROBLEMS);
  const { values, ...entry } = usePaymentEntry(subscription, kind);
  const tell = (left: SubscriptionView) => {
    paidEarlier(left);
    // The next payment is typed on purpose: a second press of the same amount would book too much.
    entry.setFields({ amount: '' });
  };
  const save = useRecordPayment({ sub, kind }, (booked, _input, sent) => {
    if (sent.asked) onSaved();
    else tell(withPayment(sent, booked));
  });
  return {
    ...entry,
    ...values,
    formId: useId(),
    kind,
    maxBytes,
    student,
    setStudent,
    picked: sub,
    problems,
    saving: save.saving,
    blocked: save.blocked,
    earlier: save.earlier && earlierText(save.earlier, { kind, now, same: save.mayBeThis }),
    error: save.error,
    due: dueIn(sub, { kind, currency: values.currency }),
    // Left under way, it could not say what the answer was: a refusal, or another amount booked.
    close: save.saving ? noop : onClose,
    pick: (chosen: SubscriptionView | null) => {
      pick(chosen);
      if (chosen) entry.startWith(chosen);
    },
    submit: (e: SubmitEvent) => {
      e.preventDefault();
      const bad = receiptProblem(values.file, maxBytes);
      const amount = parseAmount(values.form.amount);
      const receipt = bad && t.payments.error[bad];
      const day = dayProblem(values.form.day);
      setProblems({ amount: amountProblem(values.form.amount), day, receipt });
      if (bad || day || amount === null || !sub) return;
      save.send({ sub, ...values, amount, invoiceId });
    },
  };
}
