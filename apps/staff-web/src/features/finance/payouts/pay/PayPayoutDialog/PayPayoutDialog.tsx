import { Button, Dialog, FormAlert, t, teacherLabel } from '@ab/web-kit';
import { ReceiptField } from '@/features/finance/payments';
import { apiErrorText, moneyText } from '@/features/finance/subscriptions';
import type { PayPayoutDialogProps } from './PayPayoutDialog.types';
import { PayoutPayFields } from './PayoutPayFields';
import { usePayPayoutDialog } from './use-pay-payout-dialog';

/** Cash due is the amount minus per-session payments; one request settles ledger and payout. */
export function PayPayoutDialog(props: PayPayoutDialogProps) {
  const { payout, onClose } = props;
  const d = usePayPayoutDialog(props);
  const errors = { ...t.payouts.error, ...t.earnings.error };
  return (
    <Dialog
      title={t.finance.payPayoutTitle.replace('{teacher}', teacherLabel(payout.teacher))}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={d.formId} disabled={d.save.isPending}>
            {d.save.isPending ? t.earnings.saving : t.finance.confirmPaid}
          </Button>
        </>
      }
    >
      <form id={d.formId} className="grid gap-4" onSubmit={d.submit} noValidate>
        <p className="text-sm text-ink-2">
          {t.finance.payPayoutDue
            .replace('{month}', payout.month)
            .replace('{amount}', moneyText(d.due, 'EGP'))}
        </p>
        <PayoutPayFields form={d.form} set={d.patch} />
        <ReceiptField file={d.file} onChange={d.setFile} error={d.problem} />
        {d.save.isError && <FormAlert>{apiErrorText(d.save.error, errors)}</FormAlert>}
      </form>
    </Dialog>
  );
}
