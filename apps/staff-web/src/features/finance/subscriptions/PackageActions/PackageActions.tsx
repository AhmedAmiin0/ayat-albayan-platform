import { countsForMoney } from '@ab/money';
import { Button, t } from '@ab/web-kit';
import type { PackageActionsProps } from './PackageActions.types';
import { usePackageActions } from './use-package-actions';

/**
 * What can be done with one package of the list. An unused cancel is history only; a stopped one
 * still takes payments and refunds (countsForMoney), never a pause.
 */
export function PackageActions(props: PackageActionsProps) {
  const { offers, ...sub } = usePackageActions(props);
  if (!countsForMoney(props.sub)) return null;
  return (
    <div className="flex gap-2">
      {offers.payment && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!sub.canPay}
          onClick={sub.pay}
        >
          {t.payments.record}
        </Button>
      )}
      {offers.refund && (
        <Button type="button" variant="ghost" size="sm" disabled={!sub.canPay} onClick={sub.refund}>
          {t.finance.refund}
        </Button>
      )}
      {offers.pause && (
        <Button type="button" variant="ghost" size="sm" onClick={sub.pause}>
          {sub.pauseLabel}
        </Button>
      )}
      {offers.cancel && (
        <Button type="button" variant="ghost" size="sm" onClick={sub.cancel}>
          {t.subscriptions.cancel.action}
        </Button>
      )}
    </div>
  );
}
