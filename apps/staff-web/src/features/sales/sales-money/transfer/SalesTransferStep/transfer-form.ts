import type { SalesMoneySubscriptionView } from '@ab/shared';
import { parseAmount } from '@ab/money';
import type { TransferForm } from '@/features/sales/sales-money/transfer/use-sales-payment';

/** The amount starts at what is still due, or the full price when nothing is due yet. */
export const formFor = (s: SalesMoneySubscriptionView | undefined, day: string): TransferForm => ({
  amount: s ? String(s.due || s.price) : '',
  day,
  note: '',
});

/** The package fixed by step 1, else the only one offered, else none until she picks. */
export function firstPick(
  fixed: SalesMoneySubscriptionView | null,
  packages: readonly SalesMoneySubscriptionView[],
): string {
  const only = packages.length === 1 ? packages[0]?.id : undefined;
  return fixed?.id ?? only ?? '';
}

export const amountOk = (amount: string): boolean => (parseAmount(amount) ?? 0) > 0;
