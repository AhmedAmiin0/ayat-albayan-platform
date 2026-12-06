import { Button, Dialog, formErrorText, t } from '@ab/web-kit';
import { MethodSelect, ReceiptField } from '@/features/finance/payments';
import type { PayPayoutDialogProps } from './PayPayoutDialog.types';
import { usePayPayoutDialog } from './use-pay-payout-dialog';

export function PayPayoutDialog(props: PayPayoutDialogProps) {
  const { form, formId, messages, today, title, due } = usePayPayoutDialog(props);
  return (
    <form.AppForm>
      <Dialog
        title={title}
        onClose={props.onClose}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={props.onClose}>
              {t.common.cancel}
            </Button>
            <form.FormSubmit
              form={formId}
              label={t.finance.confirmPaid}
              busyLabel={t.earnings.saving}
            />
          </>
        }
      >
        <form.FormFrame id={formId} messages={messages}>
          <p className="text-sm text-ink-2">{due}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="method">
              {(f) => <MethodSelect value={f.state.value} onChange={f.handleChange} />}
            </form.Field>
            <form.AppField name="day">
              {(f) => <f.TextField type="date" dir="ltr" max={today} label={t.payments.paidAt} />}
            </form.AppField>
            <form.AppField name="note">
              {(f) => <f.TextField label={t.payments.note} />}
            </form.AppField>
          </div>
          <form.Field name="file">
            {(f) => (
              <ReceiptField
                file={f.state.value}
                onChange={f.handleChange}
                error={formErrorText(f.state.meta.errors, messages)}
              />
            )}
          </form.Field>
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
