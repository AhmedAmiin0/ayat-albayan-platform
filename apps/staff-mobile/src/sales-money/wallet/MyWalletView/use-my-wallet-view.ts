import type { MyCommissionRow } from '@ab/money';
import { useState } from 'react';
import { usePagedList } from '@/core/lib/query/use-paged-list';
import { useBellSignal } from '@/notifications';
import { useMyEarnings } from '@/sales-money/lib/my-api';

/** One shared prefix so one invalidation refreshes both queries, whatever the month. */
const MINE = ['sales', 'me'] as const;

/** Every month ('') stays out of the params, so its key and request are the unfiltered ones. */
const monthParams = (month: string) => (month === '' ? {} : { month });

/** The bell's new commission refreshes both with no extra request (useBellSignal). */
export function useMyWalletView() {
  const earnings = useMyEarnings();
  const [month, setMonth] = useState('');
  const list = usePagedList<MyCommissionRow>({
    path: '/sales/me/commissions',
    params: monthParams(month),
    pageSize: 20,
  });
  useBellSignal('commission_earned', MINE);
  // The pull runs the list's refresh (its spinner) and the balance's refetch together.
  const pull = () => {
    list.refresh();
    void earnings.refetch();
  };
  return { earnings, list, month, setMonth, pull };
}
