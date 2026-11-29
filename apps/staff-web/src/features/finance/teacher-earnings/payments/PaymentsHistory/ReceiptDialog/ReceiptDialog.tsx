import { Dialog, FormAlert, t } from '@ab/web-kit';
import { apiErrorText } from '@/features/finance/subscriptions';
import type { ReceiptDialogProps } from './ReceiptDialog.types';
import { useReceiptDialog } from './use-receipt-dialog';

export function ReceiptDialog(props: ReceiptDialogProps) {
  const signed = useReceiptDialog(props);
  return (
    <Dialog title={t.payments.receipt} onClose={props.onClose} layout="center">
      {signed.isError && <FormAlert>{apiErrorText(signed.error, t.earnings.error)}</FormAlert>}
      {signed.isPending && <p className="text-ink-3">{t.common.loading}</p>}
      {signed.data && (
        <a
          href={signed.data.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-lapis underline underline-offset-4"
        >
          {t.payments.openReceipt}
        </a>
      )}
    </Dialog>
  );
}
