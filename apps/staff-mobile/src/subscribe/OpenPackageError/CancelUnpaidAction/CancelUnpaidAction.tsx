import { t } from '@ab/mobile-kit';
import { CancelPackage } from '@/payments';
import type { CancelUnpaidActionProps } from './CancelUnpaidAction.types';

export function CancelUnpaidAction({ id, cancelUnpaid }: CancelUnpaidActionProps) {
  if (!cancelUnpaid) return null;
  return (
    <CancelPackage
      key={id}
      subscriptionId={id}
      actionLabel={t.openPackage.cancelUnpaid}
      cancel={cancelUnpaid.cancel(id)}
      stale={cancelUnpaid.stale}
      onDone={cancelUnpaid.onDone}
    />
  );
}
