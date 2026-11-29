import { cancelOffered } from '@ab/money';
import { Button, t } from '@ab/web-kit';
import { CancelPackageDialog, packageName, studentLabel } from '@/features/finance/subscriptions';
import { cancelSalesSubscription, SALES_MONEY_KEY } from '@/features/sales/sales-money/api';
import { PackageLinkAction } from '@/features/sales/sales-money/payment-link/PackageLinkAction';
import { payByCardOffered } from '@/features/sales/sales-money/payment-link/pay-by-card';
import type { PackageActionsProps } from './PackageActions.types';
import { usePackageActions } from './use-package-actions';

/** Her unpaid package: cancel it when made by mistake, or send its card link. */
export function PackageActions({ sub, own, chat, onCancelled }: PackageActionsProps) {
  const { cancelling, ask, stop } = usePackageActions();
  const link = own && payByCardOffered(sub);
  return (
    <>
      <div className="flex flex-wrap gap-2 justify-self-start">
        {cancelOffered(sub) && own && (
          <Button type="button" variant="ghost" size="sm" onClick={ask}>
            {t.subscriptions.cancel.action}
          </Button>
        )}
        {link && <PackageLinkAction subscriptionId={sub.id} currency={sub.currency} chat={chat} />}
      </div>
      {cancelling && (
        <CancelPackageDialog
          subscriptionId={sub.id}
          label={`${packageName(sub)} · ${studentLabel(sub.student)}`}
          cancel={(body) => cancelSalesSubscription(sub.id, body)}
          staleKey={SALES_MONEY_KEY}
          onClose={stop}
          onDone={onCancelled}
        />
      )}
    </>
  );
}
