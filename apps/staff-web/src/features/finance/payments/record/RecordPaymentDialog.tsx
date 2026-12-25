import type { PaymentKind } from '@ab/catalog';
import { CURRENCY_ISOS, dueOf, netPaid, owedFor, parseAmount, type PaymentView } from '@ab/money';
import { useId, useState, type SubmitEvent } from 'react';
import { Button, Dialog, Field, FormAlert, Select, t, useUploadMaxBytes } from '@ab/web-kit';
import type { SubscriptionView } from '@/features/finance/subscriptions/api';
import { apiErrorText, currencySymbol, moneyText, packageName, studentLabel } from '@/features/finance/subscriptions';
import type { StudentLabel as PickedStudent } from '@ab/shared';
import { AttachmentsField } from '@/features/finance/payments/attachments/AttachmentsField';
import { CancelActions } from './CancelActions';
import { paidAtDay } from './pay-day';
import { PaymentFields, type PaymentForm } from './PaymentFields';
import { ReceiptField, receiptProblem } from '@/features/finance/payments/attachments/ReceiptField';
import { ShortfallNote } from './ShortfallNote';
import { SubscriptionPicker } from './SubscriptionPicker';
import { usePickedPackage } from './use-picked-package';
import { useRecordPayment } from './use-record-payment';

type Props = {
  subscription?: SubscriptionView;
  /** The booking's invoice is the receipt, so nothing to upload. */
  invoiceId?: string;
  /** A refund is counted against what was paid. */
  kind?: PaymentKind;
  /** The student whose packages to offer (from an invoice). */
  student?: PickedStudent;
  onClose: () => void;
  onSaved: () => void;
};

const noop = () => undefined;
const defaultAmount = (s: SubscriptionView, kind: PaymentKind) => String(kind === 'refund' ? s.paid : dueOf(s, s.paid) || owedFor(s));
/** What a `currency` payment still owes (less stays unpaid); null for a refund or another one. */
const dueIn = (s: SubscriptionView | null, opts: { kind: PaymentKind; currency: string }): number | null =>
  s && opts.kind === 'payment' && opts.currency === s.currency ? dueOf(s, s.paid) : null;

/** The booked amount as the family sent it. */
const earlierText = (p: PaymentView) =>
  t.payments.bookedEarlier.replace('{amount}', moneyText((p.original ?? p).amount, (p.original ?? p).currency));

/** Any currency with a rate (R-PAY-01); attachments only for a bank payment. */
export function RecordPaymentDialog({ subscription, invoiceId, kind = 'payment', student: preset, onClose, onSaved }: Props) {
  const formId = useId();
  const maxBytes = useUploadMaxBytes();
  const [student, setStudent] = useState<PickedStudent | null>(preset ?? null);
  const { picked, requestId, setPicked } = usePickedPackage(subscription ?? null, kind);
  const [form, setForm] = useState<PaymentForm>({ amount: subscription ? defaultAmount(subscription, kind) : '', method: 'bank', day: paidAtDay(), note: '' });
  const [currency, setCurrency] = useState(subscription?.currency ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const save = useRecordPayment(onSaved, (sub, booked) => {
    const paid = netPaid([{ kind: 'payment', amount: sub.paid }, booked]);
    if (picked?.id === sub.id) setPicked({ ...sub, paid });
  });
  const earlier = save.data?.subscription_id === picked?.id ? save.data : null;
  // Left under way, it could not say what the answer was: a refusal, or another amount booked.
  const close = save.isPending ? noop : onClose;
  const pick = (s: SubscriptionView | null) => {
    setPicked(s);
    if (s) setForm((f) => ({ ...f, amount: defaultAmount(s, kind) }));
    if (s) setCurrency(s.currency);
  };
  const setFields = (patch: Partial<PaymentForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    if (patch.method && patch.method !== 'bank') setAttachments([]);
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const bad = receiptProblem(file, maxBytes);
    setProblem(bad && t.payments.error[bad]);
    const amountOk = parseAmount(form.amount) !== null;
    setAmountError(amountOk ? null : form.amount.trim() ? t.payments.mobile.amountInvalid : t.common.required);
    if (!bad && amountOk && picked) save.mutate({ sub: picked, clientRequestId: requestId, form, file, attachments, currency: currency || picked.currency, kind, ...(invoiceId ? { invoiceId } : {}) });
  };
  const refund = kind === 'refund';
  const title = refund ? t.finance.refundTitle : picked ? t.payments.mobile.recordFor.replace('{student}', studentLabel(picked.student)) : t.payments.record;

  return (
    <Dialog
      title={title}
      onClose={close}
      actions={
        <CancelActions onClose={close} busy={save.isPending}>
          <Button type="submit" form={formId} disabled={!picked || save.isPending}>
            {save.isPending ? t.payments.uploading : refund ? t.finance.refund : t.payments.record}
          </Button>
        </CancelActions>
      }
    >
      <form id={formId} className="grid gap-5" onSubmit={submit} noValidate>
        {!subscription && <SubscriptionPicker student={student} onStudent={setStudent} picked={picked} onPick={pick} />}
        {picked && (
          <p className="text-sm text-ink-2">
            {packageName(picked)} ·{' '}
            {t.payments.paidOf.replace('{paid}', moneyText(picked.paid, picked.currency)).replace('{price}', moneyText(owedFor(picked), picked.currency))}
          </p>
        )}
        <PaymentFields form={form} set={setFields} currency={currency} today={paidAtDay()} amountError={amountError} />
        <ShortfallNote amount={form.amount} due={dueIn(picked, { kind, currency })} currencyLabel={currencySymbol(currency)} />
        {picked && (
          <Field label={t.payments.currency} hint={currency !== picked.currency ? t.finance.convertedHint.replace('{currency}', picked.currency) : undefined}>
            {(p) => (
              <Select {...p} className="max-w-[180px]" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {[...new Set([picked.currency, ...CURRENCY_ISOS])].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        {invoiceId ? <p className="text-sm text-ink-2">{t.finance.invoiceAsReceipt}</p> : <ReceiptField file={file} onChange={setFile} error={problem} />}
        {form.method === 'bank' && <AttachmentsField files={attachments} onChange={setAttachments} maxBytes={maxBytes} />}
        {earlier && <FormAlert>{earlierText(earlier)}</FormAlert>}
        {save.isError && <FormAlert>{uploadOrApiError(save.error)}</FormAlert>}
      </form>
    </Dialog>
  );
}

/**
 * A storage failure (not an ApiError) is the upload; no answer at all (fetch's TypeError) may
 * still have been recorded, so it says so (a retry is safe); anything else maps through payments.error.
 */
function uploadOrApiError(e: unknown): string {
  if (e instanceof TypeError) return t.payments.mobile.offline;
  const text = apiErrorText(e, { ...t.payments.error, ...t.finance.error });
  return text === t.common.error && e instanceof Error && e.name === 'StorageError' ? t.payments.mobile.uploadFailed : text;
}
