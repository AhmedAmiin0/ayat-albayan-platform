import { owedFor } from '@ab/money';
import { t } from '@ab/web-kit';
import { moneyText, packageName } from '@/features/finance/subscriptions';
import type { PaidLineProps } from './PaidLine.types';

/** The package and what was paid of its price. */
export function PaidLine({ picked }: PaidLineProps) {
  const paid = moneyText(picked.paid, picked.currency);
  const price = moneyText(owedFor(picked), picked.currency);
  return (
    <p className="text-sm text-ink-2">
      {packageName(picked)} · {t.payments.paidOf.replace('{paid}', paid).replace('{price}', price)}
    </p>
  );
}
