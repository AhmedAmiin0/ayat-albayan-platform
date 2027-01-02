import { useTickedRows } from '@ab/client-core/money-save';
import type { TeacherEarningView } from '@ab/money';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { isCurrent, whyOld } from '@/features/finance/subscriptions';
import { currentMonth } from '@/features/finance/payouts';
import { balanceQuery, type Scope } from '@/features/finance/teacher-earnings/api';
import { usePermissions } from '@/features/people/auth';
import { downloadCsv } from '@/features/reporting/exports';

export function useTeacherEarningsPage(teacherId: string) {
  const scope: Scope = { kind: 'admin', teacherId };
  const canWrite = usePermissions().can('earnings.write');
  const balance = useQuery(balanceQuery(scope));
  const { data } = balance;
  const [paying, setPaying] = useState(false);
  const ticks = useTickedRows<TeacherEarningView>({ paid: data?.paid, held: paying });
  const [toast, setToast] = useState<string | null>(null);
  const ledger = useMutation({
    mutationFn: () =>
      downloadCsv({ kind: 'teacher-ledger', params: { month: currentMonth(), teacherId } }),
  });
  const onPaid = (replayed: boolean) => {
    setPaying(false);
    ticks.setTicked(() => new Map());
    setToast(replayed ? t.earnings.replayed : t.earnings.saved);
  };
  return {
    scope,
    canWrite,
    data,
    ledger,
    // Not while the balance is read again: what is left may be less than the page still shows.
    canPay: isCurrent(balance) && data !== undefined && data.outstanding > 0,
    /** Set when the balance could not be read again: what the page shows is old. */
    problem: whyOld(balance, t.common.notFound),
    selection: {
      selected: ticks.ticked,
      onSelected: (rows: ReadonlyMap<string, TeacherEarningView>) => ticks.setTicked(() => rows),
    },
    paying,
    setPaying,
    onPaid,
    toast,
    setToast,
  };
}
