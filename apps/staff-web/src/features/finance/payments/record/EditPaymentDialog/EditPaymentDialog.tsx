import { Button, Dialog, t } from '@ab/web-kit';
import { studentLabel } from '@/features/finance/subscriptions';
import { paidAtDay } from '@/features/finance/payments/record/pay-day';
import { PaymentFields } from '@/features/finance/payments/record/PaymentFields';
import type { EditPaymentDialogProps } from './EditPaymentDialog.types';
import { useEditPaymentDialog } from './use-edit-payment-dialog';

export function EditPaymentDialog(props: EditPaymentDialogProps) {
  const { form, formId, values, set, messages, amountHint } = useEditPaymentDialog(props);
  return (
    <form.AppForm>
      <Dialog
        title={t.finance.editPayment}
        description={studentLabel(props.payment.student)}
        onClose={props.onClose}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={props.onClose}>
              {t.common.cancel}
            </Button>
            <form.FormSubmit form={formId} label={t.common.save} />
          </>
        }
      >
        <form.FormFrame id={formId} messages={messages}>
          <PaymentFields
            form={values}
            set={set}
            currency={props.payment.currency}
            today={paidAtDay()}
            amountLockedReason={amountHint}
          />
        </form.FormFrame>
      </Dialog>
    </form.AppForm>
  );
}
