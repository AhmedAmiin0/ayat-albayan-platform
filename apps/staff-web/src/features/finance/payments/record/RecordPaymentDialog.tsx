import { CURRENCY_ISOS } from '@ab/money';
import { Button, Dialog, Field, FormAlert, Select, t } from '@ab/web-kit';
import { currencySymbol, packageName } from '@/features/finance/subscriptions';
import { AttachmentsField } from '@/features/finance/payments/attachments/AttachmentsField';
import { ReceiptField } from '@/features/finance/payments/attachments/ReceiptField';
import { CancelActions } from './CancelActions';
import { paidAtDay } from './pay-day';
import { dialogTitle, paidOfText, saveErrorText, submitLabel } from './payment-texts';
import { PaymentFields } from './PaymentFields';
import type { RecordPaymentDialogProps } from './RecordPaymentDialog.types';
import { ShortfallNote } from './ShortfallNote';
import { SubscriptionPicker } from './SubscriptionPicker';
import { useRecordPaymentDialog } from './use-record-payment-dialog';

/** Any currency with a rate (R-PAY-01); attachments only for a bank payment. */
export function RecordPaymentDialog(props: RecordPaymentDialogProps) {
  const pay = useRecordPaymentDialog(props);
  const { picked, currency } = pay;
  const converted = picked && currency !== picked.currency;

  return (
    <Dialog
      title={dialogTitle(picked, pay.kind)}
      onClose={pay.close}
      held={pay.saving}
      actions={
        <CancelActions onClose={pay.close} busy={pay.saving}>
          <Button type="submit" form={pay.formId} disabled={!picked || pay.blocked}>
            {submitLabel(pay)}
          </Button>
        </CancelActions>
      }
    >
      <form id={pay.formId} className="grid gap-5" onSubmit={pay.submit} noValidate>
        <fieldset className="grid min-w-0 gap-5" disabled={pay.saving}>
          {!props.subscription && (
            <SubscriptionPicker
              student={pay.student}
              onStudent={pay.setStudent}
              picked={picked}
              onPick={pay.pick}
              locked={pay.saving}
            />
          )}
          {picked && (
            <p className="text-sm text-ink-2">
              {packageName(picked)} · {paidOfText(picked)}
            </p>
          )}
          <PaymentFields
            form={pay.form}
            set={pay.setFields}
            currency={currency}
            today={paidAtDay()}
            amountError={pay.problems.amount}
            dayError={pay.problems.day}
          />
          <ShortfallNote
            amount={pay.form.amount}
            due={pay.due}
            currencyLabel={currencySymbol(currency)}
          />
          {picked && (
            <Field
              label={t.payments.currency}
              hint={
                converted
                  ? t.finance.convertedHint.replace('{currency}', picked.currency)
                  : undefined
              }
            >
              {(p) => (
                <Select
                  {...p}
                  className="max-w-[180px]"
                  value={currency}
                  onChange={(e) => pay.setCurrency(e.target.value)}
                >
                  {[...new Set([picked.currency, ...CURRENCY_ISOS])].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}
          {props.invoiceId ? (
            <p className="text-sm text-ink-2">{t.finance.invoiceAsReceipt}</p>
          ) : (
            <ReceiptField file={pay.file} onChange={pay.setFile} error={pay.problems.receipt} />
          )}
          {pay.form.method === 'bank' && (
            <AttachmentsField
              files={pay.attachments}
              onChange={pay.setAttachments}
              maxBytes={pay.maxBytes}
            />
          )}
        </fieldset>
        {pay.earlier && <FormAlert>{pay.earlier}</FormAlert>}
        {pay.error && <FormAlert>{saveErrorText(pay.error, pay.kind)}</FormAlert>}
      </form>
    </Dialog>
  );
}
