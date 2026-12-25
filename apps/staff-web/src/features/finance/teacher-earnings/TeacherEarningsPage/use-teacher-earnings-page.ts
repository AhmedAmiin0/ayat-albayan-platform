import type { TeacherEarningView } from '@ab/money';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { currentMonth } from '@/features/finance/payouts';
import { balanceQuery, type Scope } from '@/features/finance/teacher-earnings/api';
import { usePermissions } from '@/features/people/auth';
import { downloadCsv } from '@/features/reporting/exports';

export function useTeacherEarningsPage(teacherId: string) {
  const scope: Scope = { kind: 'admin', teacherId };
  const canWrite = usePermissions().can('earnings.write');
  const { data, isError, isPaused, isFetching } = useQuery(balanceQuery(scope));
  const [selected, setSelected] = useState<Map<string, TeacherEarningView>>(new Map());
  const [paying, setPaying] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const ledger = useMutation({
    mutationFn: () =>
      downloadCsv({ kind: 'teacher-ledger', params: { month: currentMonth(), teacherId } }),
  });
  const why = isPaused ? t.mobileFinance.offline : t.common.notFound;
  const onPaid = (replayed: boolean) => {
    setPaying(false);
    setSelected(new Map());
    setToast(replayed ? t.earnings.replayed : t.earnings.saved);
  };
  return {
    scope,
    canWrite,
    data,
    ledger,
    // Not while the balance is read again: what is left may be less than the page still shows.
    canPay: !isFetching && data !== undefined && data.outstanding > 0,
    /** Set when the balance could not be read again: what the page shows is old. */
    problem: isError || isPaused ? why : null,
    selection: { selected, onSelected: setSelected },
    paying,
    setPaying,
    onPaid,
    toast,
    setToast,
  };
}
