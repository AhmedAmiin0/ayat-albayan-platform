import { useMutation } from '@tanstack/react-query';
import { downloadCsv } from '@/features/reporting/exports';

export function useMonthActions({ month }: { month: string }) {
  const csv = useMutation({
    mutationFn: () => downloadCsv({ kind: 'payouts', params: { month } }),
  });
  const ledger = useMutation({
    mutationFn: () => downloadCsv({ kind: 'teacher-ledger', params: { month } }),
  });
  return { csv, ledger, failed: csv.isError || ledger.isError };
}
