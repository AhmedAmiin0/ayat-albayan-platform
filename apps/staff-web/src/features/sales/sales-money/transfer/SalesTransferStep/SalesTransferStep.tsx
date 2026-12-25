import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { CancelActions } from '@/features/finance/payments';
import { PackagePicker } from '@/features/sales/sales-money/transfer/PackagePicker';
import type { SalesTransferStepProps } from './SalesTransferStep.types';
import { TransferEntry } from './TransferEntry';
import { useSalesTransferStep } from './use-sales-transfer-step';

/** Step 2, the bank transfer: the package, its receipts and what was paid. */
export function SalesTransferStep(props: SalesTransferStepProps) {
  const step = useSalesTransferStep(props);
  const { formId, sub, saving, close, family } = step;
  return (
    <Dialog
      title={t.salesMoney.stepTransfer}
      onClose={close}
      actions={
        <CancelActions onClose={close} busy={saving}>
          {family.problem ? (
            <Button type="button" variant="secondary" onClick={family.readAgain}>
              {t.common.retry}
            </Button>
          ) : (
            <Button type="submit" form={formId} disabled={!sub || saving || family.waits}>
              {saving ? t.salesMoney.saving : t.salesMoney.saveTransfer}
            </Button>
          )}
        </CancelActions>
      }
    >
      <form id={formId} onSubmit={step.submit} noValidate>
        <fieldset className="grid min-w-0 gap-5" disabled={saving}>
          {!props.fixed && (
            <PackagePicker packages={step.offered} value={sub?.id ?? ''} onChange={step.pick} />
          )}
          {sub && (
            <TransferEntry
              {...step.entry}
              sub={sub}
              chat={props.chat}
              onClose={props.onClose}
              onBookCourse={props.onBookCourse}
            />
          )}
          {step.problems.map((problem) => (
            <FormAlert key={problem}>{problem}</FormAlert>
          ))}
        </fieldset>
      </form>
    </Dialog>
  );
}
