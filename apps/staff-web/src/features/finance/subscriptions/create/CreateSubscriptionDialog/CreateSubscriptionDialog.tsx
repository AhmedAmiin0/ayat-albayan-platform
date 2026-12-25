import { Button, Dialog, t } from '@ab/web-kit';
import { CustomAmountToggle } from '@/features/finance/subscriptions/custom-price/CustomAmountToggle';
import { CustomPriceField } from '@/features/finance/subscriptions/custom-price/CustomPriceField';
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
        onClose={props.onClose}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={props.onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" form={v.formId} disabled={v.saveBlocked}>
              {v.saveLabel}
            </Button>
          </>
        }
      >
        <form id={v.formId} className="grid gap-5" onSubmit={v.submit} noValidate>
          <PickedStudent student={v.student} fixed={v.fixedStudent} onPick={v.setStudent} />
          <PricingFields form={v.form} set={v.setPricing} />
          {v.student && v.pricing && <QuotePreview studentId={v.student.id} pricing={v.pricing} />}
          {v.student && <CustomAmountToggle {...v.price.toggle} />}
          <CustomPriceField price={v.price} />
          <StartFields day={v.day} notes={v.notes} onNotes={v.setNotes} />
          {v.failure && (
            <SaveFailure
              error={v.save.error}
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
