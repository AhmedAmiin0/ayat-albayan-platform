import { useId } from 'react';
import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { studentLabel } from '@/features/finance/subscriptions';
import { apiErrorText } from '@/features/finance/subscriptions';
import type { PaymentView } from '@/features/finance/payments/api';
import { paidAtDay } from './pay-day';
import { PaymentFields } from './PaymentFields';
import { useEditPayment } from './use-edit-payment';

interface EditPaymentProps {
  payment: PaymentView;
  onClose: () => void;
}

/** Audited, and the package status follows; a card payment's amount is Stripe's and never sent. */
export function EditPaymentDialog({ payment, onClose }: EditPaymentProps) {
  const formId = useId();
  const { form, set, amountError, locked, save, submit } = useEditPayment(payment, onClose);
  return (
    <Dialog
      title={t.finance.editPayment}
      description={studentLabel(payment.student)}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={formId} disabled={save.isPending}>
            {t.common.save}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-4" onSubmit={submit} noValidate>
        <PaymentFields
          form={form}
          set={set}
          currency={payment.currency}
          today={paidAtDay()}
          amountError={amountError}
          amountLocked={locked}
        />
        {save.isError && (
          <FormAlert>
            {apiErrorText(save.error, { ...t.payments.error, ...t.finance.error })}
          </FormAlert>
        )}
      </form>
    </Dialog>
  );
}
