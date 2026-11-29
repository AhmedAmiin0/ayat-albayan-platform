import { Button, t } from '@ab/web-kit';
import { CancelPackageDialog, packageName, studentLabel } from '@/features/finance/subscriptions';
import { cancelSalesSubscription, SALES_MONEY_KEY } from '@/features/sales/sales-money/api';
import { PackageLinkAction } from '@/features/sales/sales-money/payment-link/PackageLinkAction';
import type { PackageActionsProps } from './PackageActions.types';
import { usePackageActions } from './use-package-actions';

/** Her unpaid package: cancel it when made by mistake, or send its card link. */
export function PackageActions(props: PackageActionsProps) {
  const { cancelling, canCancel, canLink, ask, stop } = usePackageActions(props);
  return (
    <>
      <div className="flex flex-wrap gap-2 justify-self-start">
        {canCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={ask}>
            {t.subscriptions.cancel.action}
          </Button>
        )}
        {canLink && (
          <PackageLinkAction
            pkg={{ ...props.sub, studentId: props.sub.student.id }}
            chat={props.chat}
            onLinked={props.onLinked}
          />
        )}
      </div>
      {cancelling && (
        <CancelPackageDialog
          subscriptionId={props.sub.id}
          label={`${packageName(props.sub)} · ${studentLabel(props.sub.student)}`}
          cancel={(body) => cancelSalesSubscription(props.sub.id, body)}
          staleKey={SALES_MONEY_KEY}
          onClose={stop}
          onDone={props.onCancelled}
        />
      )}
    </>
  );
}
