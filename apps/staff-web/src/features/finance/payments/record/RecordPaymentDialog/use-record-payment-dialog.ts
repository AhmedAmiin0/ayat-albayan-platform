import { useId, useState, type SubmitEvent } from 'react';
import { useUploadMaxBytes } from '@ab/web-kit';
import type { SubscriptionView } from '@/features/finance/subscriptions';
import type { StudentLabel as PickedStudent } from '@ab/shared';
import { useRecordPayment } from '@/features/finance/payments/record/use-record-payment';
import { dialogTitle, submitLabel } from './record-payment.helpers';
import type { ProofFieldsProps } from './ProofFields';
import type { RecordPaymentDialogProps } from './RecordPaymentDialog.types';
import { usePaymentChecks } from './use-payment-checks';
import { usePaymentDraft } from './use-payment-draft';

export function useRecordPaymentDialog(props: RecordPaymentDialogProps) {
  const { subscription, invoiceId, kind = 'payment', onSaved } = props;
  const formId = useId();
  const maxBytes = useUploadMaxBytes();
  const [student, setStudent] = useState<PickedStudent | null>(props.student ?? null);
  const draft = usePaymentDraft(subscription, kind);
  const checks = usePaymentChecks(maxBytes);
  const { file } = checks;
  const save = useRecordPayment(onSaved);
  const { picked, form, currency, attachments } = draft;
  const send = (sub: SubscriptionView) => {
    const invoice = invoiceId ? { invoiceId } : {};
    const sent = currency || sub.currency;
    save.mutate({ sub, form, file, attachments, currency: sent, kind, ...invoice });
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const ok = checks.valid(form.amount);
    if (ok && picked) send(picked);
  };
  const refund = kind === 'refund';
  const proof: ProofFieldsProps = {
    ...(invoiceId ? { invoiceId } : {}),
    file,
    onFile: checks.setFile,
    problem: checks.problem,
    bank: form.method === 'bank',
    attachments,
    onAttachments: draft.setAttachments,
    maxBytes,
  };
  return {
    ...draft,
    formId,
    student,
    setStudent,
    proof,
    amountError: checks.amountError,
    save,
    submit,
    kind,
    title: dialogTitle(picked, refund),
    submitText: submitLabel(save.isPending, refund),
  };
}
