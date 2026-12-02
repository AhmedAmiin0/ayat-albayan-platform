import { cancelOffered } from '@ab/money';
import { CancelPackage } from '@/payments';
import { salesKeys } from '@/core/lib/keys';
import { cancelSalesPackage } from '@/sales-subscribe/hooks/use-sales-subscribe';
import { OpenPackagePicker } from '@/sales-subscribe/components/OpenPackagePicker';
import { TransferForm } from '@/sales-subscribe/components/TransferForm';
import type { TransferPackagesProps } from './TransferPackages.types';

/** A child not hers (sales.renew_any, docs/16 row 38) gets the transfer only, never cancel. */
export function TransferPackages(props: TransferPackagesProps) {
  const { open, sub, phone, bind, onPick, onDone } = props;
  const cancelShown = sub !== undefined && cancelOffered(sub) && !bind.phone;
  return (
    <>
      <OpenPackagePicker packages={open} value={sub} onChange={onPick} />
      {cancelShown ? (
        <CancelPackage
          subscriptionId={sub.id}
          key={`cancel-${sub.id}`}
          cancel={cancelSalesPackage(sub.id)}
          stale={[salesKeys.family(phone)]}
        />
      ) : null}
      {sub ? (
        <TransferForm key={sub.id} sub={sub} phone={phone} bind={bind} onDone={onDone} />
      ) : null}
    </>
  );
}
