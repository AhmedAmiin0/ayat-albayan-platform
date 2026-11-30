import { t } from '@ab/web-kit';
import { RecordPaymentDialog } from '@/features/finance/payments';
import { cancelSubscription } from '@/features/finance/subscriptions/api';
import { CancelPackageDialog } from '@/features/finance/subscriptions/cancel/CancelPackageDialog';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog';
import { packageName } from '@/features/finance/subscriptions/format';
import type { BalanceDialogProps } from './BalanceDialog.types';

/** The dialog the card opened: record a payment, cancel the current package or add one. */
export function BalanceDialog({ card, student }: BalanceDialogProps) {
  const { dialog, current, saved } = card;
  const close = () => card.open(null);
  return (
    <>
      {dialog === 'pay' && current && (
        <RecordPaymentDialog
          subscription={current}
          onClose={close}
          onSaved={saved(t.payments.saved)}
        />
      )}
      {dialog === 'cancel' && current && (
        <CancelPackageDialog
          subscriptionId={current.id}
          label={`${packageName(current)} · ${student.name}`}
          cancel={(body) => cancelSubscription(current.id, body)}
          onClose={close}
          onDone={(message) => saved(message)()}
        />
      )}
      {dialog === 'new' && (
        <CreateSubscriptionDialog
          student={student}
          onClose={close}
          onSaved={saved(t.subscriptions.saved)}
        />
      )}
    </>
  );
}
