import { useMutation } from '@tanstack/react-query';
import { usePermissions } from '@/features/people/auth';
import { downloadCsv } from '@/features/reporting/exports';

export function useMonthActions({ month }: { month: string }) {
  const csv = useMutation({
    mutationFn: () => downloadCsv({ kind: 'payouts', params: { month } }),
  });
  const ledger = useMutation({
    mutationFn: () => downloadCsv({ kind: 'teacher-ledger', params: { month } }),
  });
  const canGenerate = usePermissions().can('payouts.write');
  return { csv, ledger, canGenerate, failed: csv.isError || ledger.isError };
}
