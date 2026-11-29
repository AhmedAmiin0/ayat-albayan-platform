import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { studentLabel } from '@/features/finance/subscriptions';
import { PaymentFields } from '@/features/finance/payments/record/PaymentFields';
import type { EditPaymentDialogProps } from './EditPaymentDialog.types';
import { useEditPaymentDialog } from './use-edit-payment-dialog';

/**
 * Audited, and the package status follows. The amount is never sent from here: a card's is
 * Stripe's, any other changes only through «Edit amount», which asks first (UX-7, docs/65).
 */
export function EditPaymentDialog(props: EditPaymentDialogProps) {
  const { formId, form, set, amountHint, today, saving, error, submit } =
    useEditPaymentDialog(props);
  return (
    <Dialog
      title={t.finance.editPayment}
      description={studentLabel(props.payment.student)}
      onClose={props.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={saving}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-4" onSubmit={submit} noValidate>
        <PaymentFields
          form={form}
          set={set}
          currency={props.payment.currency}
          today={today}
          amountLockedReason={amountHint}
        />
        {error && <FormAlert>{error}</FormAlert>}
      </form>
    </Dialog>
  );
}
