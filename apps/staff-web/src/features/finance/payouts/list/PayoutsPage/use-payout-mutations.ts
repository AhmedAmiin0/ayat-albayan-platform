import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { downloadCsv } from '@/features/reporting/exports';
import { MONEY_KEY } from '@/features/finance/subscriptions';
import {
  approvePayout,
  generatePayouts,
  payoutReceiptUrl,
  type PayoutGenerateResult,
} from '@/features/finance/payouts/api';

/** Generate, approve, the receipt and the two CSV downloads of a month. */
export function usePayoutMutations(month: string) {
  const queryClient = useQueryClient();
  const [missing, setMissing] = useState<PayoutGenerateResult['missing_rates']>([]);
  const refresh = () => queryClient.invalidateQueries({ queryKey: MONEY_KEY });
  const generate = useMutation({
    mutationFn: generatePayouts,
    onSuccess: async (r) => {
      setMissing(r.missing_rates);
      await refresh();
    },
  });
  const move = useMutation({ mutationFn: approvePayout, onSuccess: refresh });
  const receipt = useMutation({
    mutationFn: payoutReceiptUrl,
    onSuccess: (r) => void window.open(r.url, '_blank', 'noopener'),
  });
  const csv = useMutation({
    mutationFn: () => downloadCsv({ kind: 'payouts', params: { month } }),
  });
  const ledger = useMutation({
    mutationFn: () => downloadCsv({ kind: 'teacher-ledger', params: { month } }),
  });
  return { missing, generate, move, receipt, csv, ledger };
}
