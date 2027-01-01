import { CancelPackage } from '@/payments';
import { salesKeys } from '@/core/lib/keys';
import { OpenPackagePicker } from '@/sales-subscribe/components/OpenPackagePicker';
import { TransferForm } from '@/sales-subscribe/components/TransferForm';
import { cancelSalesPackage } from '@/sales-subscribe/hooks/use-sales-subscribe';
import type { OwedTransferProps } from './OwedTransfer.types';

/** The family's owed packages, and the transfer for the one picked. */
export function OwedTransfer({ view }: OwedTransferProps) {
  const { sub, phone } = view;
  return (
    <>
      <OpenPackagePicker packages={view.packages} value={sub} onChange={view.pick} />
      {sub && view.cancellable ? (
        <CancelPackage
          subscriptionId={sub.id}
          key={`cancel-${sub.id}`}
          cancel={cancelSalesPackage(sub.id)}
          stale={[salesKeys.family(phone)]}
          onDone={() => view.cancelled(sub.id)}
        />
      ) : null}
      {sub ? (
        <TransferForm
          key={sub.id}
          sub={sub}
          phone={phone}
          screen={view.screen}
          bind={view.bind}
          gone={view.gone}
          read={view.read}
          onRetry={view.retry}
          entry={view.entry}
          meanwhile={view.meanwhile}
          clientRequestId={view.idOf(sub.id)}
          onChange={view.changeOf(sub.id)}
          onBooked={view.booked}
        />
      ) : null}
    </>
  );
}
