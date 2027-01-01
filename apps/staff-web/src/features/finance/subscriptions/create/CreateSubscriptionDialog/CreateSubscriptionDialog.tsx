import { Button, Dialog, t } from '@ab/web-kit';
import { CancelActions } from '@/features/finance/payments';
import { CustomAmountToggle } from '@/features/finance/subscriptions/custom-price/CustomAmountToggle';
import { CustomPriceField } from '@/features/finance/subscriptions/custom-price/CustomPriceField';
import { EarlierPackage } from '@/features/finance/subscriptions/create/EarlierPackage';
import { PricingFields } from '@/features/finance/subscriptions/create/PricingFields';
import { QuotePreview } from '@/features/finance/subscriptions/create/QuotePreview';
import { CancelUnpaid } from './CancelUnpaid';
import type { CreateSubscriptionDialogProps } from './CreateSubscriptionDialog.types';
import { PickedStudent } from './PickedStudent';
import { PriceChanged } from './PriceChanged';
import { SaveFailure } from './SaveFailure';
import { StartFields } from './StartFields';
import { useCreateSubscriptionDialog } from './use-create-subscription-dialog';

/** Priced by the API's quote (R-SUB-01); a past start with set_start_date asks used lessons. */
export function CreateSubscriptionDialog(props: CreateSubscriptionDialogProps) {
  const v = useCreateSubscriptionDialog(props);
  return (
    <>
      <Dialog
        title={t.subscriptions.new}
        onClose={v.close}
        held={v.saving}
        actions={
          <CancelActions onClose={v.close} busy={v.saving}>
            <Button type="submit" form={v.formId} disabled={v.saveBlocked}>
              {v.saveLabel}
            </Button>
          </CancelActions>
        }
      >
        <form id={v.formId} className="grid gap-5" onSubmit={v.submit} noValidate>
          <fieldset className="grid min-w-0 gap-5" disabled={v.saving}>
            <PickedStudent student={v.student} fixed={v.fixedStudent} onPick={v.setStudent} />
            <PricingFields form={v.form} set={v.setPricing} />
            {v.quoted && <QuotePreview {...v.quoted} />}
            {v.student && <CustomAmountToggle {...v.price.toggle} />}
            <CustomPriceField price={v.price} />
            <StartFields day={v.day} notes={v.notes} onNotes={v.setNotes} />
          </fieldset>
          <EarlierPackage made={v.earlier} />
          {v.failure && (
            <SaveFailure
              error={v.error}
              studentName={v.studentName}
              onStartFrom={v.day.pickDay}
              onCancelUnpaid={v.setCancelId}
            />
          )}
          {v.changed && (
            <PriceChanged quote={v.changed} busy={v.saving} onConfirm={v.confirmNewPrice} />
          )}
        </form>
      </Dialog>
      {v.cancelId && (
        <CancelUnpaid
          subscriptionId={v.cancelId}
          studentName={v.studentName}
          onClose={v.closeCancel}
          onDone={v.cancelled}
        />
      )}
    </>
  );
}
