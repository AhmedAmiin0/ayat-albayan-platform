import { Button, Dialog, t } from '@ab/web-kit';
import { CustomAmountToggle } from '@/features/finance/subscriptions/custom-price/CustomAmountToggle';
import { CustomPriceField } from '@/features/finance/subscriptions/custom-price/CustomPriceField';
import { PricingFields } from '@/features/finance/subscriptions/create/PricingFields';
import { QuotePreview } from '@/features/finance/subscriptions/create/QuotePreview';
import { CancelUnpaid } from './CancelUnpaid';
import type { CreateSubscriptionDialogProps } from './CreateSubscriptionDialog.types';
import { SaveFailure } from './SaveFailure';
import { StartFields } from './StartFields';
import { StudentLine } from './StudentLine';
import { useCreateSubscriptionDialog } from './use-create-subscription-dialog';

/** Priced by the API's quote (R-SUB-01); a past start with set_start_date asks used lessons. */
export function CreateSubscriptionDialog(props: CreateSubscriptionDialogProps) {
  const { formId, student, save, price, start, cancel, ...d } = useCreateSubscriptionDialog(props);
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
            <Button type="submit" form={formId} disabled={!student || save.isPending}>
              {save.isPending ? t.common.saving : t.common.save}
            </Button>
          </>
        }
      >
        <form id={formId} className="grid gap-5" onSubmit={d.submit} noValidate>
          <StudentLine student={student} preset={!!props.student} onPick={d.setStudent} />
          <PricingFields form={d.form} set={d.patchForm} />
          {student && (
            <>
              <QuotePreview studentId={student.id} pricing={d.pricing} />
              <CustomAmountToggle {...price.toggle} />
            </>
          )}
          <CustomPriceField price={price} />
          <StartFields start={start} notes={d.notes} setNotes={d.setNotes} />
          {save.isError && (
            <SaveFailure
              error={save.error}
              studentName={d.studentName}
              onStartFrom={start.pickDay}
              onCancelUnpaid={cancel.ask}
            />
          )}
        </form>
      </Dialog>
      {cancel.id && (
        <CancelUnpaid
          subscriptionId={cancel.id}
          studentName={d.studentName ?? ''}
          onClose={cancel.close}
          onDone={cancel.done}
        />
      )}
    </>
  );
}
