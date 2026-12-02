import { Button, Dialog, t } from '@ab/web-kit';
import { SalesCancelUnpaid } from '@/features/sales/sales-money/subscribe/SalesCancelUnpaid';
import type { SalesSubscribeStepProps } from './SalesSubscribeStep.types';
import { SubscribeFields } from './SubscribeFields';
import { useSalesSubscribeStep } from './use-sales-subscribe-step';

export function SalesSubscribeStep(props: SalesSubscribeStepProps) {
  const step = useSalesSubscribeStep(props);
  return (
    <>
      <Dialog
        title={props.renew ? t.students.renew : t.salesMoney.newSubscription}
        onClose={props.onClose}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={props.onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" form={step.formId} disabled={step.view.disabled}>
              {step.view.label}
            </Button>
          </>
        }
      >
        <SubscribeFields step={step} students={props.students} onSaved={props.onSaved} />
      </Dialog>
      <SalesCancelUnpaid unpaid={step.unpaid} label={step.view.childName} />
    </>
  );
}
