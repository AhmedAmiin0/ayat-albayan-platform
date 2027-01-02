import { sumByCurrency } from '@ab/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t, teacherLabel } from '@ab/web-kit';
import { MONEY_KEY } from '@/features/finance/subscriptions';
import {
  approvePayout,
  generatePayouts,
  payoutReceiptUrl,
  payoutsQuery,
  type PayoutGenerateResult,
  type PayoutView,
} from '@/features/finance/payouts/api';
import { payoutColumns } from '@/features/finance/payouts/list/payout-columns';
import { usePermissions } from '@/features/people/auth';
import { usePayoutRights } from '@/features/finance/payouts/list/use-payout-rights';
import type { PayoutDialog } from '@/features/finance/payouts/pay/PayoutDialogs';

const teacherOptions = (rows: readonly PayoutView[]) =>
  [...new Set(rows.map((p) => teacherLabel(p.teacher)))].map((n) => ({ value: n, label: n }));

function useApprove(refresh: () => Promise<void>) {
  const [notice, setNotice] = useState<string | null>(null);
  const move = useMutation({
    mutationFn: (p: PayoutView) => approvePayout(p.id),
    onSuccess: async (_r, p) => {
      setNotice(t.payouts.approved.replace('{teacher}', teacherLabel(p.teacher)));
      await refresh();
    },
  });
  const approving = move.isPending ? move.variables.id : undefined;
  return { move, approving, notice, closeNotice: () => setNotice(null) };
}

export function usePayoutsMonth({ month }: { month: string }) {
  const queryClient = useQueryClient();
  const list = useQuery(payoutsQuery(month));
  const [missing, setMissing] = useState<PayoutGenerateResult['missing_rates']>([]);
  const [dialog, setDialog] = useState<PayoutDialog | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: MONEY_KEY });
  const generate = useMutation({
    mutationFn: generatePayouts,
    onSuccess: async (r) => {
      setMissing(r.missing_rates);
      await refresh();
    },
  });
  const approve = useApprove(refresh);
  const receipt = useMutation({
    mutationFn: payoutReceiptUrl,
    onSuccess: (r) => void window.open(r.url, '_blank', 'noopener'),
  });
  const rows = list.data ?? [];
  const direct = { approve: approve.move.mutate, receipt: (p: PayoutView) => receipt.mutate(p.id) };
  const columns = payoutColumns({
    may: usePayoutRights(),
    teachers: teacherOptions(rows),
    approving: approve.approving,
    onAction: (p, action) =>
      action === 'approve' || action === 'receipt'
        ? direct[action](p)
        : setDialog({ payout: p, kind: action }),
  });
  return {
    list,
    rows,
    columns,
    missing,
    dialog,
    closeDialog: () => setDialog(null),
    approve,
    generate,
    canGenerate: usePermissions().can('payouts.write'),
    isEmpty: (data: readonly PayoutView[]) => data.length === 0,
    /** The rows the table shows (its filters), summed in cents. */
    totalOf: (shown: readonly PayoutView[]) => sumByCurrency(shown).EGP ?? 0,
    error: generate.error ?? approve.move.error ?? receipt.error,
  };
}
