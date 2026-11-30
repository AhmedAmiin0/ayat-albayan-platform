import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { salesErrorText } from '@/features/sales/sales-money/errors';
import { PackagePicker } from '@/features/sales/sales-money/transfer/PackagePicker';
import { PackageSection } from './PackageSection';
import type { SalesTransferStepProps } from './SalesTransferStep.types';
import { useSalesTransferStep } from './use-sales-transfer-step';

/** A smaller amount leaves the package unpaid but still saves (R-ASST-04). */
export function SalesTransferStep(props: SalesTransferStepProps) {
  const step = useSalesTransferStep(props);
  return (
    <Dialog
      title={t.salesMoney.stepTransfer}
      onClose={props.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={step.formId} disabled={!step.sub || step.save.isPending}>
            {step.save.isPending ? t.salesMoney.saving : t.salesMoney.saveTransfer}
          </Button>
        </>
      }
    >
      <form id={step.formId} className="grid gap-5" onSubmit={step.submit} noValidate>
        {!props.fixed && (
          <PackagePicker packages={props.packages} value={step.pickedId} onChange={step.pick} />
        )}
        {step.sub && (
          <PackageSection
            sub={step.sub}
            step={step}
            onClose={props.onClose}
            onBookCourse={props.onBookCourse}
            chat={props.chat}
          />
        )}
        {step.save.isError && <FormAlert>{salesErrorText(step.save.error)}</FormAlert>}
      </form>
    </Dialog>
  );
}
