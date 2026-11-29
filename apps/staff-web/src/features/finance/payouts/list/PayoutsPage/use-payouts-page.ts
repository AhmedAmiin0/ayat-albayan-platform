import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { payoutsQuery } from '@/features/finance/payouts/api';
import type { PayoutDialog } from '@/features/finance/payouts/pay/PayoutDialogs';
import { payoutsTotal, payoutTableColumns } from './PayoutsPage.helpers';
import type { PayoutHandlers } from './PayoutsPage.types';
import { usePayoutMutations } from './use-payout-mutations';

export function usePayoutsPage(month: string) {
  const list = useQuery(payoutsQuery(month));
  const m = usePayoutMutations(month);
  const [dialog, setDialog] = useState<PayoutDialog | null>(null);
  const rows = list.data ?? [];
  const handlers: PayoutHandlers = {
    approve: (p) => m.move.mutate(p.id),
    receipt: (p) => m.receipt.mutate(p.id),
    pay: (p) => setDialog({ payout: p, kind: 'pay' }),
    reopen: (p) => setDialog({ payout: p, kind: 'reopen' }),
    unpay: (p) => setDialog({ payout: p, kind: 'unpay' }),
  };
  return {
    ...m,
    list,
    rows,
    dialog,
    closeDialog: () => setDialog(null),
    columns: payoutTableColumns(rows, handlers),
    total: payoutsTotal(rows),
    error: m.generate.error ?? m.move.error ?? m.receipt.error,
    csvFailed: m.csv.isError || m.ledger.isError,
  };
}
