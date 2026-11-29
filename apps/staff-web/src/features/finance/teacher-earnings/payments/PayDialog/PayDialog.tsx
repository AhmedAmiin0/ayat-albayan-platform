import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { PaymentFields, ReceiptField, paidAtDay } from '@/features/finance/payments';
import type { PayDialogProps } from './PayDialog.types';
import { payErrorText, paySummary } from './pay-dialog.helpers';
import { usePayDialog } from './use-pay-dialog';

/** The amount defaults to what the ticked sessions owe. */
export function PayDialog(props: PayDialogProps) {
  const { teacher, selected, onClose } = props;
  const d = usePayDialog(props);
  return (
    <Dialog
      title={t.earnings.payFor.replace('{teacher}', teacher.name)}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={d.formId} disabled={d.save.isPending || d.ceiling <= 0}>
            {d.save.isPending ? t.earnings.saving : t.earnings.confirm}
          </Button>
        </>
      }
    >
      <form id={d.formId} className="grid gap-5" onSubmit={d.submit} noValidate>
        <p className="text-sm text-ink-2">{paySummary(selected, d.ceiling)}</p>
        <PaymentFields
          form={d.form}
          set={d.patch}
          currency="EGP"
          today={paidAtDay()}
          amountError={d.amountError}
        />
        <p className="text-xs text-ink-3">{t.earnings.allocation}</p>
        <ReceiptField file={d.file} onChange={d.setFile} error={d.problem} />
        {d.save.isError && <FormAlert>{payErrorText(d.save.error)}</FormAlert>}
      </form>
    </Dialog>
  );
}
