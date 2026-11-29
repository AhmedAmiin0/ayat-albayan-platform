import { Dialog, FormAlert } from '@ab/web-kit';
import { currencySymbol } from '@/features/finance/subscriptions';
import { paidAtDay } from '@/features/finance/payments/record/pay-day';
import { PaymentFields } from '@/features/finance/payments/record/PaymentFields';
import { ShortfallNote } from '@/features/finance/payments/record/ShortfallNote';
import { SubscriptionPicker } from '@/features/finance/payments/record/SubscriptionPicker';
import { CurrencyField } from './CurrencyField';
import { PaidLine } from './PaidLine';
import { ProofFields } from './ProofFields';
import { RecordActions } from './RecordActions';
import { dueIn, uploadOrApiError } from './record-payment.helpers';
import type { RecordPaymentDialogProps } from './RecordPaymentDialog.types';
import { useRecordPaymentDialog } from './use-record-payment-dialog';

/** Any currency with a rate (R-PAY-01); attachments only for a bank payment. */
export function RecordPaymentDialog(props: RecordPaymentDialogProps) {
  const d = useRecordPaymentDialog(props);
  return (
    <Dialog
      title={d.title}
      onClose={props.onClose}
      actions={
        <RecordActions
          formId={d.formId}
          disabled={!d.picked || d.save.isPending}
          submitText={d.submitText}
          onClose={props.onClose}
        />
      }
    >
      <form id={d.formId} className="grid gap-5" onSubmit={d.submit} noValidate>
        {!props.subscription && (
          <SubscriptionPicker
            student={d.student}
            onStudent={d.setStudent}
            picked={d.picked}
            onPick={d.pick}
          />
        )}
        {d.picked && <PaidLine picked={d.picked} />}
        <PaymentFields
          form={d.form}
          set={d.setFields}
          currency={d.currency}
          today={paidAtDay()}
          amountError={d.amountError}
        />
        <ShortfallNote
          amount={d.form.amount}
          due={dueIn(d.picked, { kind: d.kind, currency: d.currency })}
          currencyLabel={currencySymbol(d.currency)}
        />
        {d.picked && (
          <CurrencyField
            packageCurrency={d.picked.currency}
            value={d.currency}
            onChange={d.setCurrency}
          />
        )}
        <ProofFields {...d.proof} />
        {d.save.isError && <FormAlert>{uploadOrApiError(d.save.error)}</FormAlert>}
      </form>
    </Dialog>
  );
}
