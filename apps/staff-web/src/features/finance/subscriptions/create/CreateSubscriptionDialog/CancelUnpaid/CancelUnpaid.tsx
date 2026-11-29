import { cancelSubscription } from '@/features/finance/subscriptions/api';
import { CancelPackageDialog } from '@/features/finance/subscriptions/cancel/CancelPackageDialog';
import type { CancelUnpaidProps } from './CancelUnpaid.types';

/** Cancels the unpaid package that refused the new one; outside the form, so its submit stays apart. */
export function CancelUnpaid({ subscriptionId, studentName, onClose, onDone }: CancelUnpaidProps) {
  return (
    <CancelPackageDialog
      subscriptionId={subscriptionId}
      label={studentName}
      cancel={(body) => cancelSubscription(subscriptionId, body)}
      onClose={onClose}
      onDone={onDone}
    />
  );
}
