import { t } from '@ab/web-kit';
import { Amount } from '@/features/finance/subscriptions';
import type { PayoutsTotalProps } from './PayoutsTotal.types';

/** Payouts are paid in EGP. */
export function PayoutsTotal({ total }: PayoutsTotalProps) {
  return (
    <p className="mt-3 flex justify-end gap-2 text-sm">
      <span className="text-ink-3">{t.expenses.total}</span>
      <Amount amount={total} currency="EGP" className="font-semibold" />
    </p>
  );
}
