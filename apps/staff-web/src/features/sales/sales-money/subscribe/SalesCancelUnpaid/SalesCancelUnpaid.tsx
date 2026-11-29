import { CancelPackageDialog } from '@/features/finance/subscriptions';
import { cancelSalesSubscription, SALES_MONEY_KEY } from '@/features/sales/sales-money/api';
import type { SalesCancelUnpaidProps } from './SalesCancelUnpaid.types';

/** Her unpaid package in the way of a new one, cancelled from the subscribe sheet. */
export function SalesCancelUnpaid({ unpaid, label }: SalesCancelUnpaidProps) {
  const { id, close, done } = unpaid;
  if (id === null) return null;
  return (
    <CancelPackageDialog
      subscriptionId={id}
      label={label}
      cancel={(body) => cancelSalesSubscription(id, body)}
      staleKey={SALES_MONEY_KEY}
      onClose={close}
      onDone={done}
    />
  );
}
